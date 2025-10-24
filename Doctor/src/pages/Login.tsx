import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Checkbox } from "../components/ui/checkbox";
import { Eye, EyeOff, Loader2 } from "lucide-react";

const Login: React.FC = () => {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(false);
  const [errors, setErrors] = useState<{ username?: string; password?: string; general?: string }>({});
  const [isLoading, setIsLoading] = useState(false);
  const [successMessage, setSuccessMessage] = useState("");
  const [backgroundIndex, setBackgroundIndex] = useState(0);

  const backgrounds = [
    "url(https://images.unsplash.com/photo-1551076805-e1869033e561?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80)",
    "url(https://images.unsplash.com/photo-1579684385127-1ef15d508118?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80)",
    "url(https://images.unsplash.com/photo-1576091160550-2173dba999ef?ixlib=rb-1.2.1&auto=format&fit=crop&w=1350&q=80)"
  ];

  // Rotate background every 10 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      setBackgroundIndex((prev) => (prev + 1) % backgrounds.length);
    }, 10000);
    return () => clearInterval(interval);
  }, []);

  const validateForm = () => {
    const newErrors: { username?: string; password?: string } = {};

    if (!username.trim()) {
      newErrors.username = "Username is required";
    }

    if (!password.trim()) {
      newErrors.password = "Password is required";
    } else if (password.length < 6) {
      newErrors.password = "Password must be at least 6 characters";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrors({});
    setSuccessMessage("");

    if (!validateForm()) {
      return;
    }

    setIsLoading(true);
    const serverUrl = import.meta.env.VITE_SERVER_URL;
    try {
      const response = await fetch(`${serverUrl}/api/auth/login`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          username: username.trim(),
          password: password,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setErrors({ general: data.error || "Login failed. Please try again." });
        return;
      }

      if (data.authId) {
        // Store AuthId in localStorage
        localStorage.setItem("authId", data.authId);
        
        // Fetch auth information using the authId
        const authResponse = await fetch(`${serverUrl}/api/auth/${data.authId}`);
        const authData = await authResponse.json();
        
        if (authData.entityId) {
          // Fetch practitioner information using the entityId
          const practitionerResponse = await fetch(`${serverUrl}/api/practitioner/${authData.entityId}`);
          const practitionerData = await practitionerResponse.json();
          
          // Add token expiration (24 hours from now)
          const tokenExpires = Date.now() + 24 * 60 * 60 * 1000;
          
          // Store complete practitioner data in localStorage
          localStorage.setItem("practitioner", JSON.stringify({
            ...practitionerData,
            token: data.token,
            tokenExpires: tokenExpires
          }));
        }

        setSuccessMessage(`Welcome ${username}! Redirecting to dashboard...`);
        
        setTimeout(() => {
          navigate("/dashboard");
        }, 1500);
      }
    } catch (error) {
      console.error("Network error:", error);
      setErrors({ general: "Network error. Please check your connection and try again." });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      className="min-h-screen relative flex items-center justify-center p-4 transition-all duration-1000 ease-in-out"
      style={{
        backgroundImage: backgrounds[backgroundIndex],
        backgroundSize: "cover",
        backgroundPosition: "center",
      }}
    >
      {/* Background Overlay - Changes opacity based on loading state */}
      <div className={`absolute inset-0 bg-black transition-opacity duration-300 ${isLoading ? 'opacity-40' : 'opacity-20'}`} />

      {/* Login Modal */}
      <div className="relative z-10 w-full max-w-md">
        <div className={`bg-white rounded-2xl shadow-2xl p-8 transition-all duration-300 ${isLoading ? 'opacity-90' : 'opacity-100'}`}>
          {/* Logo */}
          <div className="mb-2 flex flex-col items-center cursor-pointer">
            <img 
              src="/logo.png" 
              alt="Logo" 
              className="h-40 w-40 transition-transform duration-300 hover:scale-105" 
            />
          </div>
          
          {/* Title */}
          <h1 className="text-xl font-bold text-center text-gray-900 mb-8">ConnectedEs - Doctor</h1>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Success Message */}
            {successMessage && (
              <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-md text-sm animate-fade-in">
                {successMessage}
              </div>
            )}

            {/* General Error Message */}
            {errors.general && (
              <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-md text-sm animate-fade-in">
                {errors.general}
              </div>
            )}

            {/* Username Field */}
            <div className="space-y-2">
              <Label htmlFor="username" className="text-sm font-medium text-gray-700">
                Username
              </Label>
              <Input
                id="username"
                type="text"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  if (errors.username) {
                    setErrors((prev) => ({ ...prev, username: undefined }));
                  }
                }}
                className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-colors ${
                  errors.username ? "border-red-500" : "border-gray-300"
                }`}
                placeholder=""
                disabled={isLoading}
              />
              {errors.username && (
                <p className="text-red-500 text-xs mt-1 animate-fade-in">
                  {errors.username}
                </p>
              )}
            </div>

            {/* Password Field */}
            <div className="space-y-2">
              <Label htmlFor="password" className="text-sm font-medium text-gray-700">
                Password
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (errors.password) {
                      setErrors((prev) => ({ ...prev, password: undefined }));
                    }
                  }}
                  className={`w-full px-3 py-2 pr-10 border rounded-md focus:outline-none focus:ring-2 focus:ring-green-500 focus:border-transparent transition-colors ${
                    errors.password ? "border-red-500" : "border-gray-300"
                  }`}
                  placeholder=""
                  disabled={isLoading}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700 transition-colors"
                  disabled={isLoading}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="text-red-500 text-xs mt-1 animate-fade-in">
                  {errors.password}
                </p>
              )}
            </div>

            {/* Remember Me and Forgot Password */}
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="remember"
                  checked={rememberMe}
                  onCheckedChange={(checked) => setRememberMe(checked === true)}
                  className="w-4 h-4"
                  disabled={isLoading}
                />
                <Label htmlFor="remember" className="text-sm text-gray-700">
                  Remember me
                </Label>
              </div>
              <button
                type="button"
                className="text-sm text-cyan-500 hover:text-cyan-600 font-medium disabled:opacity-50 transition-colors"
                disabled={isLoading}
              >
                Forgot Password?
              </button>
            </div>

            {/* Sign In Button */}
            <Button
              type="submit"
              disabled={isLoading}
              className="w-full bg-green-600 hover:bg-green-700 disabled:bg-green-400 text-white font-medium py-2 px-4 rounded-md transition-colors duration-300 flex items-center justify-center"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Signing In...
                </>
              ) : (
                "Sign In"
              )}
            </Button>

            {/* Transparency Note */}
            <div className="text-xs text-gray-500 text-center mt-4">
              <p>We value your privacy. Your data is encrypted and securely transmitted.</p>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
};

export default Login;