import { useEffect, useRef, useState } from "react";
import api from "@/lib/api";
import { useAuth } from "@/contexts/AuthContext";
import { io } from "socket.io-client";

const socket = io("http://localhost:5000");

export default function Messages() {
  const { user } = useAuth();

  const [users, setUsers] = useState<any[]>([]);
  const [selectedUser, setSelectedUser] = useState<any>(null);
  const [messages, setMessages] = useState<any[]>([]);
  const [text, setText] = useState("");

  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!user) return;

    socket.emit("register", {
      userId: user._id,
      role: user.role,
    });

    fetchUsers();

    // Browser notification permission
    if (Notification.permission !== "granted") {
      Notification.requestPermission();
    }

  }, [user]);

  useEffect(() => {
    if (!selectedUser || !user) return;

    fetchMessages();
  }, [selectedUser]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages]);

  // ==========================
  // REALTIME NEW MESSAGE
  // ==========================
  useEffect(() => {

    socket.on("newMessage", (message) => {

      // Browser popup notification
      if (Notification.permission === "granted") {
        new Notification("New Message", {
          body: message.text,
        });
      }

      // Notification sound
      const audio = new Audio(
        "https://notificationsounds.com/storage/sounds/file-sounds-1150-pristine.mp3"
      );

      audio.play();

      if (
        message.senderId === selectedUser?._id ||
        message.receiverId === selectedUser?._id
      ) {
        setMessages((prev) => [...prev, message]);
      }
    });

    return () => {
      socket.off("newMessage");
    };

  }, [selectedUser]);

  const fetchUsers = async () => {
    try {
      const res = await api.get(`/messages/users/${user._id}`);
      setUsers(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchMessages = async () => {
    try {
      const res = await api.get(
        `/messages/${user._id}/${selectedUser._id}`
      );

      setMessages(res.data);

    } catch (err) {
      console.error(err);
    }
  };

  const sendMessage = async () => {
    if (!text.trim()) return;

    try {
      const res = await api.post("/messages", {
        senderId: user._id,
        receiverId: selectedUser._id,
        text,
      });

      socket.emit("sendMessage", res.data);

      setMessages((prev) => [...prev, res.data]);

      setText("");

    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="h-[86vh] flex overflow-hidden rounded-2xl bg-[#111b21] text-white border border-[#2a3942]">

      {/* LEFT SIDEBAR */}
      <div className="w-[320px] bg-[#111b21] border-r border-[#2a3942] flex flex-col">

        <div className="p-5 border-b border-[#2a3942]">
          <h1 className="text-2xl font-bold tracking-wide">
            Messages
          </h1>
        </div>

        <div className="overflow-y-auto flex-1">

          {users.map((u) => (
            <div
              key={u._id}
              onClick={() => setSelectedUser(u)}
              className={`p-4 cursor-pointer transition-all duration-200 border-b border-[#202c33]
              
              ${
                selectedUser?._id === u._id
                  ? "bg-[#2a3942]"
                  : "hover:bg-[#202c33]"
              }`}
            >
              <div className="flex items-center gap-3">

                <div className="w-12 h-12 rounded-full bg-green-500 flex items-center justify-center text-lg font-bold">
                  {u.name?.charAt(0)}
                </div>

                <div>
                  <p className="font-semibold text-white">
                    {u.name}
                  </p>

                  <p className="text-sm text-[#8696a0] capitalize">
                    {u.role}
                  </p>
                </div>
              </div>
            </div>
          ))}

        </div>
      </div>

      {/* RIGHT CHAT */}
      <div className="flex-1 flex flex-col bg-[#0b141a]">

        {selectedUser ? (
          <>

            {/* TOP BAR */}
            <div className="h-[75px] px-6 border-b border-[#2a3942] flex items-center gap-4 bg-[#202c33]">

              <div className="w-12 h-12 rounded-full bg-green-500 flex items-center justify-center text-lg font-bold">
                {selectedUser.name?.charAt(0)}
              </div>

              <div>
                <h2 className="font-semibold text-lg">
                  {selectedUser.name}
                </h2>

                <p className="text-sm text-[#8696a0] capitalize">
                  {selectedUser.role}
                </p>
              </div>
            </div>

            {/* CHAT AREA */}
            <div
              className="flex-1 overflow-y-auto p-6 space-y-4"
              style={{
                backgroundImage:
                  "url('https://www.transparenttextures.com/patterns/dark-mosaic.png')",
              }}
            >
              {messages.map((msg, index) => {

                const isMine = msg.senderId === user._id;

                return (
                  <div
                    key={index}
                    className={`flex ${
                      isMine
                        ? "justify-end"
                        : "justify-start"
                    }`}
                  >
                    <div
                      className={`max-w-[70%] px-5 py-3 rounded-2xl text-[15px] shadow-lg
                      
                      ${
                        isMine
                          ? "bg-[#005c4b] text-white rounded-br-sm"
                          : "bg-[#202c33] text-white rounded-bl-sm"
                      }`}
                    >
                      {msg.text}

                      <div className="text-[11px] text-gray-300 mt-1 text-right">
                        {new Date(msg.createdAt).toLocaleTimeString([], {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}

              <div ref={bottomRef}></div>
            </div>

            {/* INPUT */}
            <div className="p-4 border-t border-[#2a3942] bg-[#202c33] flex items-center gap-3">

              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Type a message..."
                className="flex-1 bg-[#2a3942] text-white border-none outline-none px-5 py-3 rounded-full placeholder:text-[#8696a0]"
              />

              <button
                onClick={sendMessage}
                className="bg-[#00a884] hover:bg-[#06cf9c] transition-all duration-200 px-6 py-3 rounded-full font-semibold"
              >
                Send
              </button>
            </div>

          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-[#8696a0]">

            <div className="text-7xl mb-5">
              💬
            </div>

            <h2 className="text-3xl font-semibold mb-2">
              Start Messaging
            </h2>

            <p className="text-lg">
              Select a user from the sidebar
            </p>
          </div>
        )}
      </div>
    </div>
  );
}