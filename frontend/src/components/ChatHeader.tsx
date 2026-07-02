import { User } from "@/context/AppContext";
import { Menu, UserCircle } from "lucide-react";
import React from "react";

interface ChatHeaderProps {
  user: User | null;
  setSidebarOpen: (open: boolean) => void;
  isTyping: boolean;
  onlineUsers: string[];
}

const ChatHeader = ({
  user,
  setSidebarOpen,
  isTyping,
  onlineUsers,
}: ChatHeaderProps) => {
  const isOnlineUser = user && onlineUsers.includes(user._id);
  return (
    <>
      {/* mobile menu toggle */}
      <div className="sm:hidden fixed top-4 right-4 z-30">
        <button
          className="p-3 bg-gray-800 rounded-lg hover:bg-gray-700 transition-colors"
          onClick={() => setSidebarOpen(true)}
        >
          <Menu className="w-5 h-5 text-gray-200" />
        </button>
      </div>

      {/* chat header */}
      <div className="mb-6 bg-slate-950/45 backdrop-blur-md rounded-2xl border border-white/5 p-5 shadow-lg shadow-black/10">
        <div className="flex items-center gap-4">
          {user ? (
            <>
              <div className="relative">
                <div className="w-12 h-12 rounded-full bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20 shadow-inner">
                  <UserCircle className="w-7 h-7 text-indigo-300" />
                </div>
                {/* online user setup */}
                {isOnlineUser && (
                  <span className="absolute -bottom-0.5 -right-0.5 w-4 h-4 rounded-full bg-emerald-500 border-2 border-slate-950">
                    <span className="absolute inset-0 rounded-full bg-emerald-500 animate-ping opacity-75"></span>
                  </span>
                )}
              </div>

              {/* user info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-3 mb-0.5">
                  <h2 className="text-xl font-bold text-white tracking-wide truncate">
                    {user.name}
                  </h2>
                </div>

                <div className="flex items-center gap-2">
                  {isTyping ? (
                    <div className="flex items-center gap-2 text-sm">
                      <div className="flex gap-1 items-center">
                        <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full dot-bounce-delay-1"></div>
                        <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full dot-bounce-delay-2"></div>
                        <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full dot-bounce-delay-3"></div>
                      </div>
                      <span className="text-indigo-400 font-semibold tracking-wide text-xs">
                        typing...
                      </span>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <div
                        className={`w-2 h-2 rounded-full ${
                          isOnlineUser ? "bg-emerald-500 shadow-md shadow-emerald-500/50" : "bg-slate-500"
                        }`}
                      ></div>
                      <span
                        className={`text-xs font-semibold ${
                          isOnlineUser ? "text-emerald-400" : "text-gray-400"
                        }`}
                      >
                        {isOnlineUser ? "Online" : "Offline"}{" "}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            </>
          ) : (
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-white/5 flex items-center justify-center border border-white/5">
                <UserCircle className="w-7 h-7 text-indigo-300/60" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-gray-300 tracking-wide">
                  Select a conversation
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  Choose a chat from the sidebar to start messaging
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
};

export default ChatHeader;
