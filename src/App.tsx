import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import { PubNubProvider } from "./contexts/PubNubContext";
import Index from "@/pages/Index";
import Admin from "@/pages/Admin";
import "./index.css";

function App() {
  return (
    <PubNubProvider>
      <Router>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/admin" element={<Admin />} />
        </Routes>
      </Router>
    </PubNubProvider>
  );
}

export default App;
