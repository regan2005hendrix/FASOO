"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { createClient } from "@/lib/supabase/client";

export interface OrderChatMessage {
  id: string;
  order_id: string;
  sender_id: string;
  sender_role: "customer" | "delivery_partner";
  message_text: string;
  is_read: boolean;
  created_at: string;
}

interface OrderChatDrawerProps {
  orderId: string;
  orderNumber: string;
  peerName: string;
  viewerRole: "customer" | "delivery_partner";
  isClosedOrder?: boolean;
  onClose: () => void;
  onMessagesRead?: () => void;
}

function formatMessageTime(iso: string): string {
  try {
    return new Date(iso).toLocaleTimeString("en-IN", {
      timeZone: "Asia/Kolkata",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  } catch {
    return "";
  }
}

/**
 * Real-time Supabase chat drawer strictly scoped between the customer and assigned rider.
 */
export function OrderChatDrawer({
  orderId,
  orderNumber,
  peerName,
  viewerRole,
  isClosedOrder = false,
  onClose,
  onMessagesRead,
}: OrderChatDrawerProps) {
  const [messages, setMessages] = useState<OrderChatMessage[]>([]);
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement>(null);

  const fetchMessages = useCallback(async () => {
    try {
      const res = await fetch(`/api/orders/${orderId}/messages`, { cache: "no-store" });
      const json = await res.json();
      if (res.ok && json.success) {
        setMessages(json.messages || []);
        await fetch(`/api/orders/${orderId}/messages`, { method: "PATCH" });
        onMessagesRead?.();
      } else {
        setError(json.error || "Unable to load messages.");
      }
    } catch {
      setError("Connection error loading chat.");
    } finally {
      setIsLoading(false);
    }
  }, [orderId, onMessagesRead]);

  useEffect(() => {
    void fetchMessages();

    const supabase = createClient();
    const channel = supabase
      .channel(`order-chat-${orderId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "order_messages",
          filter: `order_id=eq.${orderId}`,
        },
        (payload) => {
          const incoming = payload.new as OrderChatMessage;
          setMessages((prev) =>
            prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]
          );
          if (incoming.sender_role !== viewerRole) {
            void fetch(`/api/orders/${orderId}/messages`, { method: "PATCH" });
            onMessagesRead?.();
          }
        }
      )
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [orderId, viewerRole, fetchMessages, onMessagesRead]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = inputText.trim();
    if (!trimmed || isSending || isClosedOrder) return;

    setIsSending(true);
    setError(null);
    try {
      const res = await fetch(`/api/orders/${orderId}/messages`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ messageText: trimmed }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setError(json.error || "Failed to send message.");
      } else {
        setInputText("");
        if (json.message) {
          setMessages((prev) =>
            prev.some((m) => m.id === json.message.id) ? prev : [...prev, json.message]
          );
        }
      }
    } catch {
      setError("Network error sending message.");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-xs p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Order ${orderNumber} Chat`}
        className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl border border-indigo-100 flex flex-col h-[78vh] sm:h-[540px] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#0A1068] text-white px-4 py-3.5 flex items-center justify-between flex-shrink-0">
          <div className="min-w-0">
            <h3 className="text-sm font-extrabold text-white truncate">
              Chat with {peerName}
            </h3>
            <p className="text-[11px] font-semibold text-indigo-200 font-mono">
              {orderNumber} · Live Order Messages
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close chat"
            className="w-9 h-9 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center cursor-pointer"
          >
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-[#ECE4F9]/35">
          {isLoading ? (
            <p className="text-xs font-semibold text-indigo-900/70 text-center py-8">
              Connecting live chat...
            </p>
          ) : messages.length === 0 ? (
            <div className="text-center py-8 px-4">
              <p className="text-xs font-bold text-[#0A1068]">No messages yet</p>
              <p className="text-[11px] font-medium text-indigo-900/65 mt-1">
                Coordinate gate instructions, landmark details, or pickup status directly here.
              </p>
            </div>
          ) : (
            messages.map((msg) => {
              const isMine = msg.sender_role === viewerRole;
              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isMine ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`max-w-[82%] px-3.5 py-2.5 rounded-2xl text-xs font-semibold leading-relaxed ${
                      isMine
                        ? "bg-[#0A1068] text-white rounded-br-xs"
                        : "bg-white text-[#0A1068] border border-indigo-100 rounded-bl-xs"
                    }`}
                  >
                    {msg.message_text}
                  </div>
                  <span className="text-[10px] font-medium text-indigo-900/60 mt-1 tabular-nums">
                    {isMine ? "You" : peerName} · {formatMessageTime(msg.created_at)}
                  </span>
                </div>
              );
            })
          )}
          <div ref={bottomRef} />
        </div>

        {error && (
          <div className="px-4 py-2 bg-rose-50 border-t border-rose-200 text-rose-900 text-xs font-bold">
            {error}
          </div>
        )}

        <form
          onSubmit={handleSend}
          className="p-3 bg-white border-t border-indigo-100 flex items-center gap-2 flex-shrink-0"
        >
          <input
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            disabled={isClosedOrder || isSending}
            placeholder={
              isClosedOrder ? "Order completed — chat closed" : "Type a message..."
            }
            maxLength={1000}
            className="flex-1 px-3.5 py-2.5 rounded-xl border border-indigo-200 bg-indigo-50/30 text-xs font-semibold text-[#0A1068] placeholder:text-indigo-900/45 focus:outline-none focus:border-[#0A1068] min-h-[42px]"
          />
          <button
            type="submit"
            disabled={isClosedOrder || isSending || !inputText.trim()}
            className="px-4 py-2.5 rounded-xl bg-[#0A1068] hover:bg-[#141C8A] disabled:opacity-45 text-[#CCFF00] text-xs font-extrabold cursor-pointer min-h-[42px]"
          >
            {isSending ? "..." : "Send"}
          </button>
        </form>
      </div>
    </div>
  );
}
