"use client";

import React, { useState, useEffect } from "react";

interface ReferralModalProps {
  isOpen: boolean;
  onClose: () => void;
  user?: any;
  onOpenAuth?: () => void;
}

export function ReferralModal({ isOpen, onClose, user, onOpenAuth }: ReferralModalProps) {
  const [referralCode, setReferralCode] = useState<string>("");
  const [referralLink, setReferralLink] = useState<string>("");
  const [totalInvited, setTotalInvited] = useState<number>(0);
  const [totalEarned, setTotalEarned] = useState<number>(0);
  const [pendingFriends, setPendingFriends] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isCopied, setIsCopied] = useState<boolean>(false);
  const [isLinkCopied, setIsLinkCopied] = useState<boolean>(false);

  useEffect(() => {
    if (!isOpen || !user) {
      setIsLoading(false);
      return;
    }

    let isMounted = true;
    setIsLoading(true);

    fetch("/api/referrals/me")
      .then((res) => res.json())
      .then((data) => {
        if (!isMounted) return;
        if (data.success) {
          setReferralCode(data.referralCode || `FASOO-${user.id.substring(0, 6).toUpperCase()}`);
          setReferralLink(data.referralLink || `${window.location.origin}/?ref=${data.referralCode}`);
          setTotalInvited(data.totalInvited || 0);
          setTotalEarned(data.totalEarned || 0);
          setPendingFriends(data.pendingFriends || 0);
        }
      })
      .catch(() => {
        if (!isMounted) return;
        setReferralCode(`FASOO-${user.id.substring(0, 6).toUpperCase()}`);
        setReferralLink(`${window.location.origin}/?ref=FASOO-${user.id.substring(0, 6).toUpperCase()}`);
      })
      .finally(() => {
        if (isMounted) setIsLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen, user]);

  if (!isOpen) return null;

  const handleCopyCode = () => {
    if (!referralCode) return;
    navigator.clipboard.writeText(referralCode);
    setIsCopied(true);
    setTimeout(() => setIsCopied(false), 2200);
  };

  const handleCopyLink = () => {
    const link = referralLink || `${window.location.origin}/?ref=${referralCode}`;
    navigator.clipboard.writeText(link);
    setIsLinkCopied(true);
    setTimeout(() => setIsLinkCopied(false), 2200);
  };

  const handleWhatsAppShare = () => {
    const link = referralLink || `${window.location.origin}/?ref=${referralCode}`;
    const text = `Hey! Here is ₹150 OFF your first gourmet meal at FASOO. Use my referral code *${referralCode}* on orders above ₹450: ${link}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-fade-in"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="referral-modal-title"
        className="bg-white rounded-[32px] w-full max-w-md overflow-hidden shadow-2xl border border-purple-100 animate-scale-up text-[#0A1068] relative"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header with Neon Badge */}
        <div className="p-6 bg-gradient-to-br from-[#070CA6] via-[#0A1068] to-[#141A88] text-white relative overflow-hidden">
          <div className="absolute -right-6 -bottom-6 w-32 h-32 rounded-full bg-[#CCFF00]/10 blur-xl pointer-events-none" />
          <div className="flex items-center justify-between mb-3">
            <span className="bg-[#CCFF00] text-[#0A1068] text-[10px] font-black uppercase px-2.5 py-1 rounded-full tracking-wider shadow-xs inline-flex items-center gap-1">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className="w-3.5 h-3.5 text-[#0A1068]">
                <polyline points="20 12 20 22 4 22 4 12" />
                <rect x="2" y="7" width="20" height="5" />
                <line x1="12" y1="22" x2="12" y2="7" />
                <path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z" />
                <path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z" />
              </svg>
              <span>Give ₹150, Get ₹150</span>
            </span>
            <button
              type="button"
              aria-label="Close referral dialog"
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer transition-colors"
            >
              <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
              </svg>
            </button>
          </div>

          <h2 id="referral-modal-title" className="text-xl font-black text-white tracking-tight">
            Invite Friends &amp; Eat for Free
          </h2>
          <p className="text-xs text-indigo-200 font-semibold mt-1 leading-relaxed">
            Gift your friends <span className="text-[#CCFF00] font-black">₹150 OFF</span> on their first order above ₹450. When their meal arrives, you get <span className="text-[#CCFF00] font-black">₹150</span> back!
          </p>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-4">
          {!user ? (
            <div className="p-5 rounded-2xl bg-purple-50/70 border border-purple-200 text-center space-y-3">
              <p className="text-xs font-bold text-slate-600">
                Sign in to get your unique referral link and start earning ₹150 vouchers for every friend who orders!
              </p>
              <button
                type="button"
                onClick={() => {
                  try {
                    sessionStorage.setItem("fasoo_pending_referral_modal", "1");
                  } catch { }
                  onClose();
                  if (onOpenAuth) onOpenAuth();
                }}
                className="w-full bg-[#0A1068] hover:bg-[#141A88] text-[#CCFF00] font-black text-xs py-3 rounded-xl cursor-pointer shadow-md transition-all active:scale-98"
              >
                Sign In to Get Referral Link
              </button>
            </div>
          ) : isLoading ? (
            <div className="py-8 text-center text-xs font-bold text-slate-400">
              Generating your personal referral link...
            </div>
          ) : (
            <>
              {/* Code Box */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-purple-100 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-[10px] font-black uppercase text-slate-400 tracking-wider">
                    Your Referral Code
                  </div>
                  <div className="text-base font-black text-[#0A1068] tracking-widest font-mono">
                    {referralCode}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className={`px-3.5 py-2 rounded-xl text-xs font-black cursor-pointer transition-all active:scale-95 shadow-xs ${
                    isCopied
                      ? "bg-emerald-600 text-white"
                      : "bg-[#0A1068] hover:bg-[#141A88] text-[#CCFF00]"
                  }`}
                >
                  {isCopied ? "Copied!" : "Copy Code"}
                </button>
              </div>

              {/* Action Buttons: WhatsApp & Copy Link */}
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={handleWhatsAppShare}
                  className="w-full py-3.5 rounded-2xl bg-[#25D366] hover:bg-[#20bd5a] text-white font-black text-xs flex items-center justify-center gap-2 shadow-md cursor-pointer transition-all active:scale-98"
                >
                  <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                    <path d="M12.031 6.172c-3.181 0-5.767 2.586-5.768 5.766-.001 1.298.38 2.27 1.019 3.287l-.582 2.128 2.182-.573c.978.58 1.911.928 3.145.929 3.178 0 5.767-2.587 5.768-5.766.001-3.187-2.575-5.77-5.764-5.771zm3.392 8.244c-.144.405-.837.774-1.17.824-.312.045-.632.062-.976-.048-.682-.218-1.579-.769-2.264-1.454-.686-.686-1.237-1.583-1.455-2.265-.111-.345-.094-.665-.049-.977.05-.333.419-1.026.824-1.17.133-.048.28-.024.379.056.126.103.409.734.468.868.058.133.048.246-.027.35-.075.105-.157.172-.259.274-.105.105-.181.189-.092.342.179.308.614.939 1.139 1.464.525.525 1.156.96 1.464 1.139.153.089.237.013.342-.092.102-.102.169-.184.274-.259.104-.075.217-.085.35-.027.134.059.765.342.868.468.08.099.104.246.056.379zM12 2C6.477 2 2 6.477 2 12c0 1.891.524 3.662 1.435 5.176L2 22l4.981-1.393A9.957 9.957 0 0012 22c5.523 0 10-4.477 10-10S17.523 2 12 2zm0 18c-1.609 0-3.111-.456-4.385-1.246l-.314-.196-2.951.825.828-2.915-.213-.339A7.954 7.954 0 014 12c0-4.411 3.589-8 8-8s8 3.589 8 8-3.589 8-8 8z" />
                  </svg>
                  <span>Share on WhatsApp</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-[#0A1068] font-bold text-xs flex items-center justify-center gap-2 cursor-pointer transition-all"
                >
                  <svg className="w-3.5 h-3.5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <rect x="9" y="9" width="13" height="13" rx="2" ry="2" />
                    <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
                  </svg>
                  <span>{isLinkCopied ? "Link Copied to Clipboard!" : "Copy Invite Link"}</span>
                </button>
              </div>

              {/* Stats Grid */}
              <div className="pt-2 border-t border-slate-100 grid grid-cols-3 gap-2 text-center">
                <div className="p-2.5 rounded-xl bg-purple-50/60 border border-purple-100">
                  <div className="text-base font-black text-[#0A1068]">{totalInvited}</div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Friends Joined</div>
                </div>
                <div className="p-2.5 rounded-xl bg-emerald-50/60 border border-emerald-100">
                  <div className="text-base font-black text-emerald-800">₹{totalEarned}</div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Total Earned</div>
                </div>
                <div className="p-2.5 rounded-xl bg-amber-50/60 border border-amber-100">
                  <div className="text-base font-black text-amber-800">{pendingFriends}</div>
                  <div className="text-[10px] font-bold text-slate-500 uppercase">Orders Pending</div>
                </div>
              </div>
            </>
          )}

          {/* Guarantee Note */}
          <p className="text-[10px] text-center text-slate-400 font-semibold">
            Referral discount applies on first orders of ₹450+. Reward voucher is instantly unlocked once your friend&apos;s meal is delivered.
          </p>
        </div>
      </div>
    </div>
  );
}
