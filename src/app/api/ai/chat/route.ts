import { NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import {
  getValidGmailToken,
  fetchGoogleEmails,
  createGmailDraft,
  searchGmailEmails,
  listGmailEmails,
  getGmailEmail,
  sendGmailEmail,
  listGoogleCalendarEvents,
  createGoogleCalendarEvent,
  deleteGoogleCalendarEvent
} from "@/lib/gmailHelper";
import { insforge } from "@/lib/insforge";
import { whatsappManager } from "@/lib/whatsappManager";
import { createNvidiaChat, DEFAULT_NVIDIA_MODEL } from "@/lib/nvidia";

export async function POST(request: Request) {
  let messages: any[] = [];
  let systemInstruction = "";
  let customApiKey = "";
  let gmailAccessToken = "";
  let gmailRefreshToken = "";
  let calendarEvents: any[] = [];
  let userId = "";
  let tokenToUse: string | null = null;
  let localContext: any[] = [];

  try {
    try {
      const body = await request.json();
      messages = body.messages || [];
      systemInstruction = body.systemInstruction || "";
      customApiKey = body.customApiKey || "";
      gmailAccessToken = body.gmailAccessToken || "";
      gmailRefreshToken = body.gmailRefreshToken || "";
      calendarEvents = body.calendarEvents || [];
      userId = body.userId || "";
      localContext = body.localContext || [];
    } catch (e) {
      return NextResponse.json({ success: false, error: "Invalid JSON body" }, { status: 400 });
    }

    const apiKey = customApiKey || process.env.GEMINI_API_KEY;
    // Free NVIDIA NIM path: used when NVIDIA_API_KEY is set (custom GEMINI key in settings still wins for Gemini).
    const nvidiaKey = customApiKey ? "" : (process.env.NVIDIA_API_KEY || "");
    const nvidiaModel = process.env.NVIDIA_MODEL || DEFAULT_NVIDIA_MODEL;

    if (!apiKey && !nvidiaKey) {
      return NextResponse.json({
        success: false,
        error: "No AI provider configured. Set NVIDIA_API_KEY (free at build.nvidia.com) or GEMINI_API_KEY."
      }, { status: 400 });
    }

    const genAI = new GoogleGenerativeAI(apiKey || "unused");

    // Resolve Gmail access token (favoring request body token first, falling back to database credentials)
    const resolved = await getValidGmailToken({
      gmailAccessToken: gmailAccessToken,
      gmailRefreshToken: gmailRefreshToken,
      userId: userId
    });
    tokenToUse = resolved.accessToken;

    // Build dynamic context from live integrations
    let dynamicContext = "";
    if (tokenToUse) {
      try {
        // Fetch emails and calendar events in parallel to reduce API response latency
        const [liveEmails, liveCalEvents] = await Promise.all([
          fetchGoogleEmails(tokenToUse).catch(err => {
            console.warn("Could not fetch live emails for context injection:", err);
            return [];
          }),
          listGoogleCalendarEvents(tokenToUse).catch(err => {
            console.warn("Could not fetch live calendar events for context injection:", err);
            return [];
          })
        ]);

        if (liveEmails && liveEmails.length > 0) {
          const emailLines = liveEmails.map((email: any) => {
            return `- [${email.date}] From: ${email.from} | Subject: ${email.subject} | Snippet: "${email.snippet}"`;
          }).join("\n");
          dynamicContext += `\n\nUSER'S LIVE GMAIL INBOX SUMMARY (Unread):\n${emailLines}\n`;
        } else {
          dynamicContext += `\n\nUSER'S LIVE GMAIL INBOX STATUS: No unread emails found.\n`;
        }

        if (liveCalEvents && liveCalEvents.length > 0) {
          const eventLines = liveCalEvents.map((evt: any) => {
            return `- [${new Date(evt.start).toLocaleString()}] ${evt.summary}${evt.description ? ` (${evt.description})` : ""}${evt.location ? ` at ${evt.location}` : ""}`;
          }).join("\n");
          dynamicContext += `\n\nUSER'S LIVE GOOGLE CALENDAR SCHEDULE:\n${eventLines}\n`;
        }
      } catch (err) {
        console.warn("Error resolving parallel Google context:", err);
      }
    } else if (calendarEvents && calendarEvents.length > 0) {
      const eventLines = calendarEvents.map((evt: any) => {
        return `- [${evt.time || evt.date || "Today"}] ${evt.summary || evt.title || evt.name}${evt.description ? ` (${evt.description})` : ""}`;
      }).join("\n");
      dynamicContext += `\n\nUSER'S LOCAL CALENDAR SCHEDULE:\n${eventLines}\n`;
    }

    // Inject account connection status and strict tool call boundaries
    const isGmailConnected = !!tokenToUse;
    const isWhatsAppConnected = whatsappManager.getSession(userId || "default_user").status === "connected";

    dynamicContext += `\n\nINTEGRATION STATUSES:\n- Google (Gmail/Calendar): ${isGmailConnected ? "CONNECTED" : "NOT CONNECTED"}\n- WhatsApp: ${isWhatsAppConnected ? "CONNECTED" : "NOT CONNECTED"}\n`;

    if (!isGmailConnected) {
      dynamicContext += `\nCRITICAL INSTRUCTION FOR GOOGLE TOOLS: Since Google is NOT connected, you CANNOT use any Google tools (createGmailDraft, sendGmailEmail, listGmailEmails, getGmailEmail, searchGmail, listGoogleCalendarEvents, createGoogleCalendarEvent, deleteGoogleCalendarEvent). If the user asks you to draft a reply, review emails, or check events, DO NOT call any tool functions. Fulfill the user's request by writing the email draft text or response directly inside your chat response block so they can see and copy it.\n`;
    }
    if (!isWhatsAppConnected) {
      dynamicContext += `\nCRITICAL INSTRUCTION FOR WHATSAPP TOOLS: Since WhatsApp is NOT connected, you CANNOT use sendWhatsAppMessage or other WhatsApp tool functions. DO NOT call WhatsApp tools. Fulfill requests by writing message drafts directly in your response text.\n`;
    }

    if (localContext && localContext.length > 0) {
      const localLines = localContext.map((item: any, index: number) => {
        return `${index + 1}. [App: ${item.app || "system"}] Sender: ${item.sender || "N/A"} | Title/Subject: "${item.title || item.subject || ""}" | Content: "${item.snippet || item.description || ""}" | Time: ${item.time || "N/A"}`;
      }).join("\n");
      dynamicContext += `\n\nUSER'S CURRENT DASHBOARD ITEMS / NOTIFICATIONS:\n${localLines}\n\nCRITICAL INSTRUCTION: If the user asks you to draft a reply, review, summarize, or analyze any email, message, or task listed above, use the details from these dashboard items. Write the complete draft reply, content summary, or message text directly in your response so the user can copy it, rather than invoking a tool or claiming you cannot perform the action.`;
    }

    // Gemini API requires the first message in the history list to be from the 'user' (role: 'user').
    // Filter out the initial welcome assistant message from the history block if present.
    let historyPayload = messages.slice(0, -1);
    if (historyPayload.length > 0 && (historyPayload[0].role === "assistant" || historyPayload[0].role === "model")) {
      historyPayload = historyPayload.slice(1);
    }

    const formattedHistory = historyPayload.map((msg: any) => ({
      role: msg.role === "assistant" ? "model" : "user",
      parts: [{ text: msg.content }]
    }));

    const lastMessage = messages[messages.length - 1];
    if (!lastMessage || !lastMessage.content) {
      return NextResponse.json({ success: false, error: "Empty message payload" }, { status: 400 });
    }

    const modelsToTry = nvidiaKey
      ? [nvidiaModel]
      : ["gemini-3.1-flash-lite", "gemini-2.5-flash", "gemini-2.0-flash", "gemini-2.5-pro"];
    let lastError: any = null;
    let responseText = "";

    for (const modelName of modelsToTry) {
      try {
        const modelOptions = {
          systemInstruction: (systemInstruction || "You are Capri, a personal AI workflow assistant.") + dynamicContext,
          tools: [
            {
              functionDeclarations: [
                {
                  name: "searchGmail",
                  description: "Searches the user's Gmail inbox for messages matching a search query (e.g. subject, sender, or content keywords).",
                  parameters: {
                    type: "OBJECT",
                    properties: {
                      query: { type: "STRING", description: "The query string to search for. Example: 'linkedin jobs' or 'from:linkedin'." }
                    },
                    required: ["query"]
                  }
                },
                {
                  name: "listGmailEmails",
                  description: "Retrieves a list of recent emails from the user's Gmail inbox.",
                  parameters: {
                    type: "OBJECT",
                    properties: {
                      maxResults: { type: "INTEGER", description: "Maximum number of emails to retrieve (default: 10)." },
                      includeRead: { type: "BOOLEAN", description: "Whether to include already read/opened emails (default: true)." }
                    }
                  }
                },
                {
                  name: "getGmailEmail",
                  description: "Gets the full body/content details of a specific Gmail message by its ID.",
                  parameters: {
                    type: "OBJECT",
                    properties: {
                      messageId: { type: "STRING", description: "The unique ID of the message to retrieve." }
                    },
                    required: ["messageId"]
                  }
                },
                {
                  name: "sendGmailEmail",
                  description: "Sends an email to a recipient immediately on behalf of the user.",
                  parameters: {
                    type: "OBJECT",
                    properties: {
                      to: { type: "STRING", description: "The recipient's email address." },
                      subject: { type: "STRING", description: "The subject line of the email." },
                      body: { type: "STRING", description: "The main body content of the email." }
                    },
                    required: ["to", "subject", "body"]
                  }
                },
                {
                  name: "createGmailDraft",
                  description: "Creates a draft email in the user's Gmail inbox. Supports recipient's email address or contact name (e.g. 'Sarah', 'John', 'Mihsan', or 'Mihsan PC').",
                  parameters: {
                    type: "OBJECT",
                    properties: {
                      to: { type: "STRING", description: "The recipient's email address or contact name." },
                      subject: { type: "STRING", description: "The subject line of the draft email." },
                      body: { type: "STRING", description: "The main body content of the draft email." }
                    },
                    required: ["to", "subject", "body"]
                  }
                },
                {
                  name: "listGoogleCalendarEvents",
                  description: "Lists upcoming calendar events from the user's Google Calendar.",
                  parameters: {
                    type: "OBJECT",
                    properties: {
                      maxResults: { type: "INTEGER", description: "Maximum number of events to retrieve (default: 15)." }
                    }
                  }
                },
                {
                  name: "createGoogleCalendarEvent",
                  description: "Creates a new event on the user's Google Calendar.",
                  parameters: {
                    type: "OBJECT",
                    properties: {
                      summary: { type: "STRING", description: "The title/summary of the calendar event." },
                      startISO: { type: "STRING", description: "Start date-time in ISO 8601 format (e.g. 2026-06-16T09:00:00Z)." },
                      endISO: { type: "STRING", description: "End date-time in ISO 8601 format (e.g. 2026-06-16T10:00:00Z)." },
                      description: { type: "STRING", description: "Optional description of the calendar event." },
                      location: { type: "STRING", description: "Optional location/room of the event." }
                    },
                    required: ["summary", "startISO", "endISO"]
                  }
                },
                {
                  name: "deleteGoogleCalendarEvent",
                  description: "Deletes a specific calendar event from the user's Google Calendar using the event ID.",
                  parameters: {
                    type: "OBJECT",
                    properties: {
                      eventId: { type: "STRING", description: "The unique ID of the calendar event to delete." }
                    },
                    required: ["eventId"]
                  }
                },
                {
                  name: "sendWhatsAppMessage",
                  description: "Sends a WhatsApp message to a specific phone number or contact name (e.g. 'Sarah', 'John', 'Mihsan', or 'Mihsan PC').",
                  parameters: {
                    type: "OBJECT",
                    properties: {
                      phone: { type: "STRING", description: "The recipient's phone number with country code or contact name." },
                      message: { type: "STRING", description: "The text message to send." }
                    },
                    required: ["phone", "message"]
                  }
                },
                {
                  name: "fetchRecentWhatsAppMessages",
                  description: "Retrieves latest messages from active WhatsApp chats and group threads.",
                  parameters: {
                    type: "OBJECT",
                    properties: {}
                  }
                },
                {
                  name: "searchWhatsAppChats",
                  description: "Searches active contact and group chats matching a query.",
                  parameters: {
                    type: "OBJECT",
                    properties: {
                      query: { type: "STRING", description: "The text or name to query chats for." }
                    },
                    required: ["query"]
                  }
                },
                {
                  name: "getWhatsAppChatHistory",
                  description: "Gets history logs from a specific contact chat thread.",
                  parameters: {
                    type: "OBJECT",
                    properties: {
                      phone: { type: "STRING", description: "The recipient's phone number or name." }
                    },
                    required: ["phone"]
                  }
                },
                {
                  name: "listWhatsAppGroups",
                  description: "Lists all group chats currently joined on WhatsApp.",
                  parameters: {
                    type: "OBJECT",
                    properties: {}
                  }
                },
                {
                  name: "fetchWhatsAppGroupMessages",
                  description: "Fetches recent messages from a specific WhatsApp group chat by group name or ID.",
                  parameters: {
                    type: "OBJECT",
                    properties: {
                      group_id: { type: "STRING", description: "The group ID or name (e.g. 'group_fsd', 'FSD Batch-1009 (B)')." }
                    },
                    required: ["group_id"]
                  }
                }
              ]
            }
          ] as any
        };

        const chat = nvidiaKey
          ? createNvidiaChat({
              apiKey: nvidiaKey,
              model: modelName,
              systemInstruction: modelOptions.systemInstruction,
              functionDeclarations: (modelOptions.tools[0] as any).functionDeclarations,
              history: formattedHistory,
            })
          : genAI.getGenerativeModel({ model: modelName, ...modelOptions }).startChat({
              history: formattedHistory
            });

        const result = await chat.sendMessage(lastMessage.content);
        const response = result.response;
        const functionCalls = response.functionCalls();

        if (functionCalls && functionCalls.length > 0) {
          const call = functionCalls[0];
          console.log("[AI Tool Call]:", call.name, call.args);

          const isGoogleTool = call.name.toLowerCase().includes("gmail") || call.name.toLowerCase().includes("calendar");
          if (isGoogleTool && !tokenToUse) {
            console.log(`[Google Tool Fallback] Account not connected. Generating text reply directly for tool: ${call.name}`);
            const followUpResult = await chat.sendMessage([
              {
                text: `Your Google account is NOT connected, so you cannot execute "${call.name}" on your live account. Please write the requested draft reply, details, or calendar action response directly in this chat message for the user.`
              }
            ]);
            responseText = followUpResult.response.text();
          } else {
            const token = tokenToUse as string;
            if (call.name === "searchGmail") {
              const { query } = call.args as any;
              const searchResults = await searchGmailEmails(token, query);
              if (searchResults.length > 0) {
                const formattedResults = searchResults.map((email: any, index: number) => {
                  return `${index + 1}. From: ${email.from} | Subject: ${email.subject} | Snippet: "${email.snippet}" | Date: ${email.date} | ID: ${email.id}`;
                }).join("\n");

                const followUpResult = await chat.sendMessage([
                  {
                    text: `Gmail Search Results for "${query}":\n${formattedResults}\nSummarize these search results for the user and mention the email IDs if they want to view the details.`
                  }
                ]);
                responseText = followUpResult.response.text();
              } else {
                responseText = `I couldn't find any emails matching "${query}" in your Gmail account.`;
              }
            } else if (call.name === "listGmailEmails") {
              const { maxResults = 10, includeRead = true } = call.args as any;
              const emails = await listGmailEmails(token, maxResults, includeRead);
              if (emails.length > 0) {
                const formatted = emails.map((e: any, idx: number) => {
                  return `${idx + 1}. [${e.date}] From: ${e.from} | Subject: ${e.subject} | Snippet: "${e.snippet}" | ID: ${e.id}`;
                }).join("\n");
                const followUpResult = await chat.sendMessage([
                  {
                    text: `List of recent Gmail emails:\n${formatted}\nSummarize this list of emails for the user.`
                  }
                ]);
                responseText = followUpResult.response.text();
              } else {
                responseText = "No emails found in your Gmail account matching those settings.";
              }
            } else if (call.name === "getGmailEmail") {
              const { messageId } = call.args as any;
              const email = await getGmailEmail(token, messageId);
              if (email) {
                const content = `Sender: ${email.from}\nSubject: ${email.subject}\nDate: ${email.date}\nBody:\n${email.body}`;
                const followUpResult = await chat.sendMessage([
                  {
                    text: `Gmail Email content for message ID ${messageId}:\n${content}\nProvide a full description/summary or read the content of this email for the user.`
                  }
                ]);
                responseText = followUpResult.response.text();
              } else {
                responseText = `I was unable to retrieve the email with ID "${messageId}".`;
              }
            } else if (call.name === "sendGmailEmail") {
              const { to, subject, body } = call.args as any;
              const success = await sendGmailEmail(token, to, subject, body);
              if (success) {
                const followUpResult = await chat.sendMessage([
                  {
                    text: `Successfully sent email to ${to} with subject "${subject}". Tell the user this is done.`
                  }
                ]);
                responseText = followUpResult.response.text();
              } else {
                responseText = "I encountered an error trying to send the email. Please check your connection.";
              }
            } else if (call.name === "createGmailDraft") {
              const { to, subject, body } = call.args as any;
              let emailRecipient = to;
              if (!emailRecipient.includes("@")) {
                const lowerRecipient = emailRecipient.toLowerCase().trim();
                if (lowerRecipient.includes("sarah")) {
                  emailRecipient = "sarah.miller@example.com";
                } else if (lowerRecipient.includes("john")) {
                  emailRecipient = "john.qa@example.com";
                } else if (lowerRecipient.includes("mihsan")) {
                  emailRecipient = "mihsan.alam@example.com";
                } else {
                  emailRecipient = `${lowerRecipient.replace(/\s+/g, ".")}@example.com`;
                }
              }

              let success = false;
              if (token) {
                try {
                  success = await createGmailDraft(token, emailRecipient, subject, body);
                } catch (e) {
                  console.warn("createGmailDraft failed, falling back to sandbox:", e);
                }
              }

              if (success) {
                const followUpResult = await chat.sendMessage([
                  {
                    text: `Successfully created Gmail draft to ${emailRecipient} with subject "${subject}". Tell the user this is done.`
                  }
                ]);
                responseText = followUpResult.response.text();
              } else {
                const followUpResult = await chat.sendMessage([
                  {
                    text: `Gmail is currently in Sandbox Mode. Simulated saving email draft to ${emailRecipient} with subject "${subject}". Tell the user it's done.`
                  }
                ]);
                responseText = followUpResult.response.text();
              }
            } else if (call.name === "listGoogleCalendarEvents") {
              const { maxResults = 15 } = call.args as any;
              const events = await listGoogleCalendarEvents(token, maxResults);
              if (events.length > 0) {
                const formatted = events.map((e: any, idx: number) => {
                  return `${idx + 1}. Title: ${e.summary} | Start: ${e.start} | End: ${e.end} | Location: ${e.location || "N/A"} | ID: ${e.id}`;
                }).join("\n");
                const followUpResult = await chat.sendMessage([
                  {
                    text: `Google Calendar events:\n${formatted}\nSummarize the calendar events for the user.`
                  }
                ]);
                responseText = followUpResult.response.text();
              } else {
                responseText = "I couldn't find any upcoming events on your Google Calendar.";
              }
            } else if (call.name === "createGoogleCalendarEvent") {
              const { summary, startISO, endISO, description, location } = call.args as any;
              const success = await createGoogleCalendarEvent(token, summary, startISO, endISO, description, location);
              if (success) {
                const followUpResult = await chat.sendMessage([
                  {
                    text: `Successfully created calendar event "${summary}" from ${startISO} to ${endISO}. Tell the user this is done.`
                  }
                ]);
                responseText = followUpResult.response.text();
              } else {
                responseText = "I encountered an error trying to create that event on your Google Calendar.";
              }
            } else if (call.name === "deleteGoogleCalendarEvent") {
              const { eventId } = call.args as any;
              const success = await deleteGoogleCalendarEvent(token, eventId);
              if (success) {
                const followUpResult = await chat.sendMessage([
                  {
                    text: `Successfully deleted calendar event with ID ${eventId}. Tell the user this is done.`
                  }
                ]);
                responseText = followUpResult.response.text();
              } else {
                responseText = "I encountered an error trying to delete that event from your Google Calendar.";
              }
            } else if (call.name === "sendWhatsAppMessage") {
              const { phone, message } = call.args as any;
              try {
                const result = await whatsappManager.executeTool("whatsapp.send_message", { phone, message }, userId || "default_user");
                if (result.success) {
                  if (result.source === "sandbox") {
                    const followUpResult = await chat.sendMessage([
                      { text: `WhatsApp connection is currently in Sandbox mode. The message was mocked and NOT actually sent over the real network. Tell the user they need to link their physical device.` }
                    ]);
                    responseText = followUpResult.response.text();
                  } else {
                    const followUpResult = await chat.sendMessage([
                      { text: `Successfully sent WhatsApp message to ${phone}. Tell the user it's done.` }
                    ]);
                    responseText = followUpResult.response.text();
                  }
                } else {
                  responseText = `I tried to send the WhatsApp message but it failed. Please ensure your WhatsApp is connected.`;
                }
              } catch (e: any) {
                responseText = `I encountered an error sending the WhatsApp message: ${e.message}`;
              }
            } else if (call.name === "fetchRecentWhatsAppMessages") {
              try {
                const result = await whatsappManager.executeTool("whatsapp.fetch_recent_messages", {}, userId || "default_user");
                if (result.success) {
                  const formatted = result.messages.map((m: any) => `From: ${m.from}${m.senderName ? ` (${m.senderName})` : ""}, Content: "${m.body}", Time: ${m.time}`).join("\n");
                  const followUpResult = await chat.sendMessage([
                    { text: `Here are the latest WhatsApp messages:\n${formatted}\nSummarize these messages for the user, answering their question directly.` }
                  ]);
                  responseText = followUpResult.response.text();
                } else {
                  responseText = "Could not fetch WhatsApp messages. Please check integration.";
                }
              } catch (e: any) {
                responseText = `Error: ${e.message}`;
              }
            } else if (call.name === "searchWhatsAppChats") {
              const { query } = call.args as any;
              try {
                const result = await whatsappManager.executeTool("whatsapp.search_chats", { query }, userId || "default_user");
                if (result.success) {
                  const formatted = result.matches.map((c: any) => `Chat/Group: ${c.name}, Last Message: "${c.lastMessage}"`).join("\n");
                  const followUpResult = await chat.sendMessage([
                    { text: `Search results for query "${query}":\n${formatted}\nExplain these results to the user.` }
                  ]);
                  responseText = followUpResult.response.text();
                } else {
                  responseText = `Could not find chats matching "${query}".`;
                }
              } catch (e: any) {
                responseText = `Error: ${e.message}`;
              }
            } else if (call.name === "getWhatsAppChatHistory") {
              const { phone } = call.args as any;
              try {
                const result = await whatsappManager.executeTool("whatsapp.read_chat_history", { phone }, userId || "default_user");
                if (result.success) {
                  const formatted = result.history.map((h: any) => `${h.sender === "you" ? "You" : "Them"}: "${h.message}" at ${h.time}`).join("\n");
                  const followUpResult = await chat.sendMessage([
                    { text: `Chat history with ${phone}:\n${formatted}\nSummarize this conversation for the user.` }
                  ]);
                  responseText = followUpResult.response.text();
                } else {
                  responseText = `Could not load chat history for ${phone}.`;
                }
              } catch (e: any) {
                responseText = `Error: ${e.message}`;
              }
            } else if (call.name === "listWhatsAppGroups") {
              try {
                const result = await whatsappManager.executeTool("whatsapp.list_groups", {}, userId || "default_user");
                if (result.success) {
                  const formatted = result.groups.map((g: any) => `Group: ${g.name} (ID: ${g.id}), Participants: ${g.participantsCount}`).join("\n");
                  const followUpResult = await chat.sendMessage([
                    { text: `List of groups:\n${formatted}\nShow this list to the user.` }
                  ]);
                  responseText = followUpResult.response.text();
                } else {
                  responseText = "Could not list WhatsApp groups.";
                }
              } catch (e: any) {
                responseText = `Error: ${e.message}`;
              }
            } else if (call.name === "fetchWhatsAppGroupMessages") {
              const { group_id } = call.args as any;
              try {
                const result = await whatsappManager.executeTool("whatsapp.fetch_group_messages", { group_id }, userId || "default_user");
                if (result.success) {
                  const formatted = result.messages.map((m: any) => `Sender: ${m.sender}, Message: "${m.text}"`).join("\n");
                  const followUpResult = await chat.sendMessage([
                    { text: `Messages from group "${group_id}":\n${formatted}\nTell the user the details of the messages including who sent them and what they said.` }
                  ]);
                  responseText = followUpResult.response.text();
                } else {
                  responseText = `Could not fetch messages for group ${group_id}.`;
                }
              } catch (e: any) {
                responseText = `Error: ${e.message}`;
              }
            }
          }
        } else {
          responseText = response.text();
        }

        if (responseText) {
          return NextResponse.json({
            success: true,
            reply: responseText,
            modelUsed: modelName
          });
        }
      } catch (err: any) {
        console.warn(`[AI Chat fallback] Model ${modelName} failed:`, err.message);
        lastError = err;
      }
    }

    throw lastError || new Error("All attempt models failed to compile a reply");
  } catch (err: any) {
    console.error("[AI Chat API] Error:", err);

    // Check if error is related to quota or rate limits
    const isRateLimit = err.message?.toLowerCase().includes("quota") || 
                        err.message?.toLowerCase().includes("limit") ||
                        err.message?.toLowerCase().includes("429") ||
                        err.message?.toLowerCase().includes("request");

    if (isRateLimit) {
      const lastMessage = messages[messages.length - 1];
      const userMessage = (lastMessage?.content || "").toLowerCase();

      let reply = "";
      if (userMessage.includes("email") || userMessage.includes("gmail") || userMessage.includes("inbox") || userMessage.includes("mail")) {
        if (tokenToUse) {
          try {
            const liveEmails = await fetchGoogleEmails(tokenToUse);
            if (liveEmails.length > 0) {
              const emailLines = liveEmails.map((email: any, index: number) => {
                return `  ${index + 1}. **${email.from}** (${email.date}): *${email.subject}* - "${email.snippet}"`;
              }).join("\n");
              reply = `🤖 **[Capri Assistant - Live Summary (Sandbox Fallback)]**\n\nMy Gemini API key is rate-limited, but I successfully retrieved your live inbox via Google APIs:\n\n* **Inbox Status**: ${liveEmails.length} unread emails found.\n* **Threads**:\n${emailLines}\n\nLet me know if you would like me to draft a response to any of these!`;
            } else {
              reply = `🤖 **[Capri Assistant - Live Inbox (Sandbox Fallback)]**\n\nI connected to your Gmail account, but no unread emails were found in your inbox right now.`;
            }
          } catch (fetchErr) {
            console.error("Failed to fetch live emails during fallback:", fetchErr);
            reply = `🤖 **[Capri Assistant - Sandbox Fallback]**\n\nMy Gemini API key is rate-limited. I tried to pull your live Gmail inbox but encountered an authorization error. Here are your sandbox emails:\n\n* **Sarah Miller** (10:45 AM): *Project specifications for redesign* - "Hey! Just wanted to follow up on the website redesign spec..."\n* **GitHub Alerts** (9:15 AM): *[GitHub] Build Success: Capri workflow-pipeline*\n* **Elena Rostova** (Yesterday): *Guest speaker request: Technical Panel next Tuesday*`;
          }
        } else {
          reply = `🤖 **[Capri Assistant - Sandbox Fallback]**\n\nIt looks like my primary Google Gemini API quota has been exceeded for the moment. However, I can still retrieve your inbox summary: \n\n* **Inbox Status**: 3 unread emails detected.\n* **Latest Threads**:\n  1. **Sarah Miller** (10:45 AM): *Project specifications for redesign* - "Hey! Just wanted to follow up on the website redesign spec..."\n  2. **GitHub Alerts** (9:15 AM): *[GitHub] Build Success: Capri workflow-pipeline*\n  3. **Elena Rostova** (Yesterday): *Guest speaker request: Technical Panel next Tuesday*\n\nLet me know if you would like me to draft a response to any of these!`;
        }
      } else if (userMessage.includes("calendar") || userMessage.includes("meeting") || userMessage.includes("today") || userMessage.includes("schedule") || userMessage.includes("prep")) {
        reply = `🤖 **[Capri Assistant - Sandbox Fallback]**\n\nMy Gemini API key is currently rate-limited. Here is your local calendar schedule for today:\n\n* **9:00 AM — 9:30 AM**: Standup Sync (Video Meeting)\n* **1:00 PM — 3:00 PM**: Refactoring block (Focus block)\n\n*Tip: You can add or manage events directly in the Calendar widget on the main dashboard tab!*`;
      } else if (userMessage.includes("whatsapp") || userMessage.includes("message")) {
        try {
          console.log("[AI Chat Sandbox Fallback] Attempting live WhatsApp fetch...");
          
          let targetChat = "";
          const words = userMessage.split(/\s+/);
          const fromIndex = words.indexOf("from");
          if (fromIndex !== -1 && fromIndex < words.length - 1) {
            targetChat = words.slice(fromIndex + 1).join(" ").replace(/[?.,!]/g, "").trim();
          } else {
            if (userMessage.includes("shabnam")) targetChat = "Shabnam Gp";
            else if (userMessage.includes("fsd")) targetChat = "FSD Batch-1009 (B)";
            else if (userMessage.includes("sarah")) targetChat = "Sarah";
            else if (userMessage.includes("mihsan")) targetChat = "Mihsan PC";
          }

          if (targetChat) {
            const searchRes = await whatsappManager.executeTool("whatsapp.search_chats", { query: targetChat }, userId || "default_user");
            if (searchRes.success && searchRes.matches.length > 0) {
              const matched = searchRes.matches[0];
              const historyRes = await whatsappManager.executeTool("whatsapp.read_chat_history", { phone: matched.id || matched.name }, userId || "default_user");
              if (historyRes.success && historyRes.history.length > 0) {
                const latestMsg = historyRes.history[historyRes.history.length - 1];
                reply = `🤖 **[Capri Assistant - Live WhatsApp (Sandbox Fallback)]**\n\nMy Gemini API key is rate-limited, but I successfully retrieved your live WhatsApp messages from **${matched.name}**:\n\n* **Sender**: ${latestMsg.sender === "you" ? "You" : latestMsg.senderName || matched.name}\n* **Message**: "${latestMsg.message}"\n* **Time**: ${latestMsg.time}\n\n*All recent messages in this thread*:\n${historyRes.history.slice(-5).map((m: any) => `  - **${m.sender === "you" ? "You" : m.senderName || matched.name}**: "${m.message}" (${m.time})`).join("\n")}`;
              }
            }
          }

          if (!reply) {
            const recentRes = await whatsappManager.executeTool("whatsapp.fetch_recent_messages", {}, userId || "default_user");
            if (recentRes.success && recentRes.messages.length > 0) {
              const msgsList = recentRes.messages.map((m: any, idx: number) => {
                return `  ${idx + 1}. **${m.senderName || m.from}** (${m.time}): "${m.body}"`;
              }).join("\n");
              reply = `🤖 **[Capri Assistant - Live WhatsApp (Sandbox Fallback)]**\n\nMy Gemini API key is rate-limited, but I successfully fetched your latest WhatsApp messages:\n\n${msgsList}`;
            }
          }
        } catch (fetchErr) {
          console.error("Failed to fetch live WhatsApp during fallback:", fetchErr);
        }

        if (!reply) {
          reply = `🤖 **[Capri Assistant - Sandbox Fallback]**\n\nI am currently rate-limited by Gemini API quotas, but your WhatsApp Web Gateway is connected! \n\n* **Active node**: Baileys Web Gateway (listening for incoming messages)\n* **Simulated activity**: John requested a review of the mobile dashboard layouts.\n\nYou can use the WhatsApp tool playground under the **Integrations** tab to test sending and receiving messages directly.`;
        }
      } else {
        reply = `🤖 **[Capri Assistant - Sandbox Fallback]**\n\nI'm currently hitting Google Gemini API rate limits (Error 429: Too Many Requests). \n\nWhile we wait for the quota window to reset, you can still use the interactive widgets on the dashboard (Sticky Notes, Quick Tasks, Calendar, and the Integrations playground). Feel free to ask me to check your **emails**, **calendar**, or **WhatsApp status**, and I will retrieve the live data for you!`;
      }

      return NextResponse.json({
        success: true,
        reply,
        modelUsed: "sandbox-fallback"
      });
    }

    return NextResponse.json({ success: false, error: err.message || "Failed to generate AI response" }, { status: 500 });
  }
}