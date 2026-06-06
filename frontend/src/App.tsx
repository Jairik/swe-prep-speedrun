import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { AppShell } from "./components/AppShell";
import { Dashboard } from "./pages/Dashboard";
import { TopicList } from "./pages/TopicList";
import { TopicDetail } from "./pages/TopicDetail";
import { Session } from "./pages/Session";
import { Settings } from "./pages/Settings";

export default function App() {
  return (
    <BrowserRouter>
      <AppShell>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/conceptual" element={<TopicList />} />
          <Route path="/coding" element={<TopicList />} />
          <Route path="/topics/:track/:topicId" element={<TopicDetail />} />
          <Route path="/session/:track/:topicId/:itemId" element={<Session />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AppShell>
    </BrowserRouter>
  );
}
