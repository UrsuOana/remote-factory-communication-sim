"use client";

import { useState, useEffect, useCallback } from "react";
import Head from "next/head";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Send,
  Zap,
  Power,
  RotateCcw,
  Square,
  CheckCircle2,
  XCircle,
  Wifi,
  WifiOff,
  Thermometer,
  Activity,
  Camera,
  RefreshCw,
} from "lucide-react";

interface LogEntry {
  id: number;
  command: string;
  status: "success" | "error";
  message: string;
  timestamp: Date;
}

interface TelemetryData {
  temp: number | null;
  status: string | null;
}

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";

export default function Home() {
  const [command, setCommand] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isHealthy, setIsHealthy] = useState<boolean | null>(null);
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [telemetry, setTelemetry] = useState<TelemetryData>({
    temp: null,
    status: null,
  });
  const [imageData, setImageData] = useState<string | null>(null);
  const [imageLoading, setImageLoading] = useState(false);

  const checkHealth = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/health`, {
        method: "GET",
        mode: "cors",
      });
      setIsHealthy(response.ok);
    } catch {
      setIsHealthy(false);
    }
  }, []);

  const fetchTelemetry = useCallback(async () => {
    try {
      const response = await fetch(`${API_URL}/telemetry`, {
        method: "GET",
        mode: "cors",
      });
      if (response.ok) {
        const data = await response.json();
        setTelemetry({
          temp: data.temp,
          status: data.status,
        });
      }
    } catch {
      // Silently fail for telemetry
    }
  }, []);

  const fetchImage = useCallback(async () => {
    setImageLoading(true);
    try {
      const response = await fetch(`${API_URL}/image`, {
        method: "GET",
        mode: "cors",
      });
      if (response.ok) {
        const data = await response.json();
        if (data.image) {
          setImageData(data.image);
        }
      }
    } catch {
      // Silently fail for image
    } finally {
      setImageLoading(false);
    }
  }, []);

  useEffect(() => {
    checkHealth();
    fetchTelemetry();
    fetchImage();

    const healthInterval = setInterval(checkHealth, 10000);
    const telemetryInterval = setInterval(fetchTelemetry, 3000);
    const imageInterval = setInterval(fetchImage, 5000);

    return () => {
      clearInterval(healthInterval);
      clearInterval(telemetryInterval);
      clearInterval(imageInterval);
    };
  }, [checkHealth, fetchTelemetry, fetchImage]);

  const sendCommand = async (cmd: string) => {
    if (!cmd.trim()) return;

    setIsLoading(true);
    const logId = Date.now();

    try {
      const response = await fetch(`${API_URL}/control`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        mode: "cors",
        body: JSON.stringify({ comanda: cmd }),
      });

      const data = await response.json();

      setLogs((prev) => [
        {
          id: logId,
          command: cmd,
          status: response.ok ? "success" : "error",
          message: data.message || data.error || "Command sent",
          timestamp: new Date(),
        },
        ...prev.slice(0, 9),
      ]);
    } catch (error) {
      setLogs((prev) => [
        {
          id: logId,
          command: cmd,
          status: "error",
          message: error instanceof Error ? error.message : "Connection failed",
          timestamp: new Date(),
        },
        ...prev.slice(0, 9),
      ]);
    } finally {
      setIsLoading(false);
      setCommand("");
    }
  };

  const quickActions = [
    {
      label: "START",
      icon: Zap,
      color: "bg-emerald-600 hover:bg-emerald-700 text-white",
    },
    {
      label: "STOP",
      icon: Square,
      color: "bg-amber-600 hover:bg-amber-700 text-white",
    },
    {
      label: "RESET",
      icon: RotateCcw,
      color: "bg-sky-600 hover:bg-sky-700 text-white",
    },
    {
      label: "POWER",
      icon: Power,
      color: "bg-rose-600 hover:bg-rose-700 text-white",
    },
  ];

  return (
    <>
      <Head>
        <title>MQTT Control Panel</title>
        <meta
          name="description"
          content="Control panel for MQTT broker commands"
        />
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </Head>

      <main className="min-h-screen bg-slate-900 p-4 md:p-8">
        <div className="mx-auto max-w-4xl space-y-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-white">
                MQTT Control Panel
              </h1>
              <p className="text-sm text-slate-400">
                Send commands to your MQTT broker
              </p>
            </div>
            <Badge
              className={`flex items-center gap-1.5 ${
                isHealthy
                  ? "bg-emerald-600 text-white hover:bg-emerald-600"
                  : "bg-rose-600 text-white hover:bg-rose-600"
              }`}
            >
              {isHealthy ? (
                <Wifi className="h-3 w-3" />
              ) : (
                <WifiOff className="h-3 w-3" />
              )}
              {isHealthy === null
                ? "Checking..."
                : isHealthy
                  ? "Online"
                  : "Offline"}
            </Badge>
          </div>

          {/* Telemetry Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Card className="bg-slate-800 border-slate-700">
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-lg bg-orange-500/20">
                    <Thermometer className="h-6 w-6 text-orange-400" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-400">Temperature</p>
                    <p className="text-2xl font-bold text-white">
                      {telemetry.temp !== null ? `${telemetry.temp}°C` : "--"}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-slate-800 border-slate-700">
              <CardContent className="pt-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-lg bg-cyan-500/20">
                    <Activity className="h-6 w-6 text-cyan-400" />
                  </div>
                  <div>
                    <p className="text-sm text-slate-400">Status</p>
                    <p className="text-2xl font-bold text-white">
                      {telemetry.status || "--"}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Image Feed */}
          <Card className="bg-slate-800 border-slate-700">
            <CardHeader className="flex flex-row items-center justify-between">
              <div>
                <CardTitle className="text-white flex items-center gap-2">
                  <Camera className="h-5 w-5 text-slate-400" />
                  Live Feed
                </CardTitle>
                <CardDescription className="text-slate-400">
                  Camera image from device
                </CardDescription>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={fetchImage}
                disabled={imageLoading}
                className="border-slate-600 text-slate-300 hover:bg-slate-700 hover:text-white"
              >
                <RefreshCw
                  className={`h-4 w-4 mr-1.5 ${imageLoading ? "animate-spin" : ""}`}
                />
                Refresh
              </Button>
            </CardHeader>
            <CardContent>
              <div className="rounded-lg overflow-hidden bg-slate-900 aspect-video flex items-center justify-center">
                {imageData ? (
                  <img
                    src={`data:image/jpeg;base64,${imageData}`}
                    alt="Live feed"
                    className="w-full h-full object-contain"
                  />
                ) : (
                  <p className="text-slate-500">No image available</p>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Command Input */}
          <Card className="bg-slate-800 border-slate-700">
            <CardHeader>
              <CardTitle className="text-white">Send Command</CardTitle>
              <CardDescription className="text-slate-400">
                Enter a custom command or use quick actions below
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  sendCommand(command);
                }}
                className="flex gap-2"
              >
                <Input
                  value={command}
                  onChange={(e) => setCommand(e.target.value)}
                  placeholder="Enter command..."
                  disabled={isLoading}
                  className="flex-1 bg-slate-900 border-slate-600 text-white placeholder:text-slate-500 focus-visible:ring-sky-500"
                />
                <Button
                  type="submit"
                  disabled={isLoading || !command.trim()}
                  className="bg-sky-600 hover:bg-sky-700 text-white"
                >
                  <Send className="mr-2 h-4 w-4" />
                  Send
                </Button>
              </form>

              <div className="flex flex-wrap gap-2">
                {quickActions.map((action) => (
                  <Button
                    key={action.label}
                    size="sm"
                    onClick={() => sendCommand(action.label)}
                    disabled={isLoading}
                    className={action.color}
                  >
                    <action.icon className="mr-1.5 h-3.5 w-3.5" />
                    {action.label}
                  </Button>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Command Log */}
          <Card className="bg-slate-800 border-slate-700">
            <CardHeader>
              <CardTitle className="text-white">Command Log</CardTitle>
              <CardDescription className="text-slate-400">
                Recent commands and their responses
              </CardDescription>
            </CardHeader>
            <CardContent>
              {logs.length === 0 ? (
                <p className="text-center text-sm text-slate-500 py-8">
                  No commands sent yet
                </p>
              ) : (
                <div className="space-y-2">
                  {logs.map((log) => (
                    <div
                      key={log.id}
                      className="flex items-start gap-3 rounded-lg border border-slate-700 bg-slate-900 p-3 text-sm"
                    >
                      {log.status === "success" ? (
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                      ) : (
                        <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                      )}
                      <div className="flex-1 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <code className="font-mono font-medium text-white">
                            {log.command}
                          </code>
                          <span className="text-xs text-slate-500">
                            {log.timestamp.toLocaleTimeString()}
                          </span>
                        </div>
                        <p className="text-slate-400">{log.message}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Connection Info */}
          <Card className="bg-slate-800 border-slate-700">
            <CardContent className="pt-6">
              <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
                <div className="text-slate-400">
                  <span className="font-medium text-white">API URL:</span>{" "}
                  {API_URL}
                </div>
                <div className="text-slate-400">
                  <span className="font-medium text-white">Topic:</span>{" "}
                  control/comanda
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </>
  );
}
