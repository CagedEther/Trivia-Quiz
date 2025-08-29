import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Crown, Shield, AlertTriangle } from "lucide-react";
import { usePubNub } from "@/contexts/PubNubContext";

import NewQuizAdminPanel from "@/components/NewQuizAdminPanel";


const Admin = () => {
  const [adminPassword, setAdminPassword] = useState("");
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const navigate = useNavigate();
  
  // Get PubNub context
  const { connectToPubNub, disconnectFromPubNub } = usePubNub();

  const handleLogin = () => {
    // Confirm the password - in production, use proper authentication
    if (adminPassword === "xyz") {
      setIsAuthenticated(true);
      setErrorMessage("");
      
      // PubNub connection is now handled automatically in NewQuizAdminPanel
      console.log('🔌 Admin login successful - PubNub will connect automatically');
    } else {
      setErrorMessage("Invalid password. Please try again.");
      setAdminPassword("");
    }
  };

  const handleLogout = () => {
    setIsAuthenticated(false);
    setAdminPassword("");
    setErrorMessage("");
    
    // Disconnect from PubNub when logging out
    console.log('🔌 Disconnecting admin from PubNub...');
    disconnectFromPubNub();
    
    navigate("/");
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleLogin();
    }
  };

  if (isAuthenticated) {
    return (
      <div className="min-h-screen bg-gray-50">
        <div className="flex items-center justify-between p-4 bg-white border-b">
          <h1 className="text-xl font-bold">Quiz Admin Dashboard</h1>
          <Button onClick={handleLogout} variant="outline">
            Logout
          </Button>
        </div>
        <NewQuizAdminPanel />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-gradient-to-br from-slate-900 to-slate-800">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="flex items-center justify-center gap-3 mb-4">
            <Crown className="w-8 h-8 text-yellow-500" />
            <Shield className="w-8 h-8 text-blue-500" />
          </div>
          <CardTitle className="text-2xl font-bold">Games Master Access</CardTitle>
          <p className="text-sm text-muted-foreground mt-2">
            Enter the admin password to access the control panel
          </p>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="adminPassword">Admin Password</Label>
            <Input
              id="adminPassword"
              type="password"
              value={adminPassword}
              onChange={(e) => setAdminPassword(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Enter password"
              className="text-center text-lg tracking-wider"
              autoFocus
            />
          </div>

          {errorMessage && (
            <div className="flex items-center gap-2 text-destructive text-sm bg-destructive/10 p-3 rounded">
              <AlertTriangle className="w-4 h-4" />
              {errorMessage}
            </div>
          )}

          <div className="space-y-3">
            <Button onClick={handleLogin} className="w-full" size="lg">
              <Crown className="w-5 h-5 mr-2" />
              Access Control Panel
            </Button>
            
            <Button 
              onClick={() => navigate("/")} 
              variant="outline" 
              className="w-full"
            >
              Back to Quiz
            </Button>
          </div>

          <div className="text-xs text-muted-foreground text-center pt-4 border-t">
            <p>🔒 Secure admin access required</p>
            <p>Contact the system administrator for credentials</p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default Admin;
