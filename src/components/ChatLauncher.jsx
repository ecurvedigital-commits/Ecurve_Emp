import { useLocation } from "react-router-dom";
import ChatWidget from "./ChatWidget";

// Re-reads the token on every navigation, so chat follows login and logout.
const ChatLauncher = () => {
  useLocation();
  const token = localStorage.getItem("token");
  return token ? <ChatWidget key={token} token={token} /> : null;
};

export default ChatLauncher;
