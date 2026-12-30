import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import { MessageCircle, Send, UserRound } from "lucide-react";
import axiosInstance from "../../utils/axiosInstance";
import {
  getAccessToken,
  getAdminAccessToken,
} from "../../utils/tokenManager";

const getConversationId = (conversation) => String(conversation.userId);
const getSocketOrigin = () => {
  try {
    return new URL(
      axiosInstance.defaults.baseURL || window.location.origin,
      window.location.origin
    ).origin;
  } catch {
    return "";
  }
};

export default function LiveChat({ isAdmin = false }) {
  const [conversations, setConversations] = useState([]);
  const [selectedUserId, setSelectedUserId] = useState("");
  const [messages, setMessages] = useState([]);
  const [draft, setDraft] = useState("");
  const [connectionStatus, setConnectionStatus] = useState("Connecting");
  const [connectionError, setConnectionError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [loadingMessages, setLoadingMessages] = useState(false);
  const selectedUserIdRef = useRef(selectedUserId);
  const messagesContainerRef = useRef(null);
  const socketRef = useRef(null);
  const hasToken = Boolean(
    isAdmin ? getAdminAccessToken() : getAccessToken()
  );
  const socketOrigin = getSocketOrigin();

  useEffect(() => {
    selectedUserIdRef.current = selectedUserId;
  }, [selectedUserId]);

  useEffect(() => {
    let active = true;
    const token = isAdmin ? getAdminAccessToken() : getAccessToken();
    if (!token) return undefined;
    if (!socketOrigin) {
      console.error("Invalid live chat server URL.");
      return undefined;
    }

    const chatSocket = io(socketOrigin, {
      auth: { token },
      withCredentials: true,
      transports: ["websocket", "polling"],
    });
    socketRef.current = chatSocket;

    chatSocket.on("connect", () => {
      if (active) {
        setConnectionStatus("Connected");
        setConnectionError("");
      }
    });
    chatSocket.on("disconnect", () => {
      if (active) setConnectionStatus("Reconnecting");
    });
    chatSocket.on("connect_error", (error) => {
      if (active) {
        setConnectionStatus("Disconnected");
        setConnectionError(
          error.message === "Authentication failed" ||
            error.message === "Authentication required"
            ? "Your session has expired. Please sign in again."
            : "Unable to connect to live chat. Please try again."
        );
      }
    });
    chatSocket.on("chat:message", (message) => {
      if (!active) return;

      setMessages((current) => {
        if (
          (!isAdmin || selectedUserIdRef.current === message.userId) &&
          !current.some((item) => item._id === message._id)
        ) {
          return [...current, message];
        }
        return current;
      });

      if (isAdmin) {
        setConversations((current) => {
          const found = current.some(
            (conversation) => getConversationId(conversation) === message.userId
          );
          const updated = current.map((conversation) =>
            getConversationId(conversation) === message.userId
              ? {
                  ...conversation,
                  lastMessage: {
                    text: message.text,
                    senderRole: message.senderRole,
                    createdAt: message.createdAt,
                  },
                }
              : conversation
          );
          if (!found) {
            updated.push({
              userId: message.userId,
              name: message.senderRole === "user" ? message.senderName : "Customer",
              email: "",
              lastMessage: {
                text: message.text,
                senderRole: message.senderRole,
                createdAt: message.createdAt,
              },
            });
          }
          return updated.sort(
            (a, b) =>
              new Date(b.lastMessage.createdAt) -
              new Date(a.lastMessage.createdAt)
          );
        });
      }
    });

    return () => {
      active = false;
      chatSocket.disconnect();
      socketRef.current = null;
    };
  }, [isAdmin, socketOrigin]);

  useEffect(() => {
    let active = true;
    const loadConversations = async () => {
      if (!isAdmin) return;
      try {
        const response = await axiosInstance.get(
          "/api/admin/support/conversations"
        );
        if (!active) return;
        const items = response.data.conversations || [];
        setConversations(items);
        if (items.length) setSelectedUserId(getConversationId(items[0]));
      } catch (error) {
        if (active) {
          setLoadError(
            error.response?.data?.message || "Could not load conversations."
          );
        }
      }
    };

    loadConversations();
    return () => {
      active = false;
    };
  }, [isAdmin]);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const loadMessages = async () => {
      if (isAdmin && !selectedUserId) {
        setMessages([]);
        return;
      }

      setLoadingMessages(true);
      setLoadError("");
      try {
        const endpoint = isAdmin
          ? `/api/admin/support/conversations/${selectedUserId}/messages`
          : "/api/support/chat/messages";
        const response = await axiosInstance.get(endpoint, {
          signal: controller.signal,
        });
        if (active) {
          setMessages((current) => {
            const combined = new Map(
              [...(response.data.messages || []), ...current].map((message) => [
                message._id,
                message,
              ])
            );
            return [...combined.values()].sort(
              (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
            );
          });
        }
      } catch (error) {
        if (active && !controller.signal.aborted) {
          setLoadError(
            error.response?.data?.message || "Could not load chat messages."
          );
        }
      } finally {
        if (active) setLoadingMessages(false);
      }
    };

    loadMessages();
    return () => {
      active = false;
      controller.abort();
    };
  }, [isAdmin, selectedUserId]);

  useEffect(() => {
    const messagesContainer = messagesContainerRef.current;
    if (messagesContainer) {
      messagesContainer.scrollTo({
        top: messagesContainer.scrollHeight,
        behavior: "smooth",
      });
    }
  }, [messages]);

  const sendMessage = (event) => {
    event.preventDefault();
    const text = draft.trim();
    const activeSocket = socketRef.current;
    if (!text || !activeSocket?.connected || text.length > 2000) return;

    activeSocket.emit(
      "chat:send",
      { text, ...(isAdmin ? { userId: selectedUserId } : {}) },
      (response) => {
        if (response?.error) {
          setConnectionError(response.error);
          return;
        }
        setDraft("");
        setConnectionError("");
      }
    );
  };

  const selectedConversation = conversations.find(
    (conversation) => getConversationId(conversation) === selectedUserId
  );
  const displayedConnectionStatus = hasToken && socketOrigin
    ? connectionStatus
    : "Disconnected";
  const setupError = !socketOrigin
    ? "Live chat server URL is not configured correctly."
    : !hasToken
      ? "Your session has expired. Please sign in again."
      : "";

  return (
    <section className="mx-auto flex h-[min(760px,calc(100vh-190px))] min-h-[430px] max-w-6xl flex-col overflow-hidden rounded-2xl border border-[#E4DDCE] bg-white shadow-sm">
      <header className="flex items-center justify-between gap-3 border-b border-[#E4DDCE] bg-[#16241F] px-5 py-4 text-[#FAF6EF]">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#B08946] text-[#16241F]">
            <MessageCircle size={21} />
          </span>
          <div>
            <h1 className="font-bold">
              {isAdmin ? "Customer Live Chat" : "Talk to Support"}
            </h1>
            <p className="text-xs text-[#FAF6EF]/65">
              <span
                className={`mr-1.5 inline-block h-2 w-2 rounded-full ${
                  connectionStatus === "Connected"
                    ? "bg-emerald-400"
                    : "bg-amber-400"
                }`}
              />
              {displayedConnectionStatus}
            </p>
          </div>
        </div>
        <span className="hidden text-xs text-[#FAF6EF]/60 sm:block">
          Replies appear instantly
        </span>
      </header>

      <div className="flex min-h-0 flex-1">
        {isAdmin && (
          <aside className="flex w-64 shrink-0 flex-col border-r border-[#E4DDCE] bg-[#FAF6EF]/50 max-sm:w-[38%]">
            <h2 className="border-b border-[#E4DDCE] px-4 py-3 text-xs font-bold uppercase tracking-wider text-[#16241F]/55">
              Conversations
            </h2>
            <div className="flex-1 overflow-y-auto">
              {conversations.map((conversation) => {
                const conversationId = getConversationId(conversation);
                const active = selectedUserId === conversationId;
                return (
                  <button
                    key={conversationId}
                    type="button"
                    onClick={() => {
                      setMessages([]);
                      setSelectedUserId(conversationId);
                    }}
                    className={`w-full border-b border-[#E4DDCE]/70 px-4 py-3 text-left transition ${
                      active ? "bg-[#B08946]/15" : "hover:bg-white"
                    }`}
                  >
                    <span className="flex items-center gap-2">
                      <UserRound size={16} className="shrink-0 text-[#B08946]" />
                      <span className="truncate text-sm font-semibold text-[#16241F]">
                        {conversation.name}
                      </span>
                    </span>
                    <span className="mt-1 block truncate text-xs text-[#16241F]/55">
                      {conversation.lastMessage?.text}
                    </span>
                  </button>
                );
              })}
              {!conversations.length && !loadError && (
                <p className="p-4 text-sm text-[#16241F]/50">
                  No customer conversations yet.
                </p>
              )}
            </div>
          </aside>
        )}

        <div className="flex min-w-0 flex-1 flex-col">
          <div
            ref={messagesContainerRef}
            className="flex-1 space-y-3 overflow-y-auto bg-[#FCFBF8] p-4 sm:p-6"
          >
            {isAdmin && !selectedUserId ? (
              <div className="flex h-full flex-col items-center justify-center text-center text-[#16241F]/50">
                <MessageCircle size={36} className="mb-3 text-[#B08946]" />
                <p className="font-semibold">Choose a conversation</p>
                <p className="mt-1 text-sm">Customer messages will show up here.</p>
              </div>
            ) : loadingMessages ? (
              <p className="text-center text-sm text-[#16241F]/45">
                Loading messages...
              </p>
            ) : messages.length ? (
              messages.map((message) => {
                const ownMessage = message.senderRole === (isAdmin ? "admin" : "user");
                return (
                  <div
                    key={message._id}
                    className={`flex ${ownMessage ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[85%] rounded-2xl px-4 py-2.5 sm:max-w-[72%] ${
                        ownMessage
                          ? "rounded-br-md bg-[#16241F] text-white"
                          : "rounded-bl-md border border-[#E4DDCE] bg-white text-[#16241F]"
                      }`}
                    >
                      {!ownMessage && (
                        <p className="mb-1 text-[11px] font-bold text-[#B08946]">
                          {message.senderName}
                        </p>
                      )}
                      <p className="whitespace-pre-wrap break-words text-sm">
                        {message.text}
                      </p>
                      <time className="mt-1 block text-right text-[10px] opacity-60">
                        {new Date(message.createdAt).toLocaleTimeString([], {
                          hour: "numeric",
                          minute: "2-digit",
                        })}
                      </time>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="flex h-full flex-col items-center justify-center text-center text-[#16241F]/50">
                <MessageCircle size={36} className="mb-3 text-[#B08946]" />
                <p className="font-semibold">
                  {isAdmin
                    ? `Chat with ${selectedConversation?.name || "customer"}`
                    : "How can we help?"}
                </p>
                <p className="mt-1 text-sm">
                  Send a message and our team will reply here.
                </p>
              </div>
            )}
          </div>

          {(connectionError ||
            loadError ||
            setupError) && (
            <p role="alert" className="px-4 pt-2 text-sm text-rose-600">
              {connectionError || loadError || setupError}
            </p>
          )}

          <form
            onSubmit={sendMessage}
            className="flex items-end gap-2 border-t border-[#E4DDCE] bg-white p-3 sm:p-4"
          >
            <label className="sr-only" htmlFor="live-chat-message">
              Type your message
            </label>
            <textarea
              id="live-chat-message"
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey) {
                  event.preventDefault();
                  event.currentTarget.form?.requestSubmit();
                }
              }}
              maxLength={2000}
              rows={1}
              placeholder={
                isAdmin && !selectedUserId
                  ? "Choose a conversation first"
                  : "Write a message..."
              }
              disabled={
                connectionStatus !== "Connected" ||
                (isAdmin && !selectedUserId)
              }
              className="max-h-28 min-h-11 flex-1 resize-y rounded-xl border border-[#E4DDCE] px-4 py-3 text-sm text-[#16241F] outline-none transition focus:border-[#B08946] focus:ring-2 focus:ring-[#B08946]/15 disabled:bg-gray-50"
            />
            <button
              type="submit"
              disabled={
                !draft.trim() ||
                draft.length > 2000 ||
                connectionStatus !== "Connected" ||
                (isAdmin && !selectedUserId)
              }
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#B08946] text-[#16241F] transition hover:bg-[#C49A52] disabled:cursor-not-allowed disabled:opacity-45"
              aria-label="Send message"
            >
              <Send size={18} />
            </button>
          </form>
        </div>
      </div>
    </section>
  );
}
