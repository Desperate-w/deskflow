"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Slider } from "@/components/ui/slider";
import type { Agent } from "@/types/models";
import type { AgentCreateInput, AgentUpdateInput } from "@/types/api";

interface AgentFormProps {
  agent?: Agent;
  onSubmit: (data: AgentCreateInput | AgentUpdateInput) => Promise<void>;
  isLoading?: boolean;
}

export function AgentForm({ agent, onSubmit, isLoading }: AgentFormProps) {
  const [name, setName] = useState(agent?.name || "");
  const [welcomeMessage, setWelcomeMessage] = useState(agent?.welcome_message || "");
  const [systemPrompt, setSystemPrompt] = useState(agent?.system_prompt || "");
  const [temperature, setTemperature] = useState(agent?.temperature ?? 0.7);
  const [handoffThreshold, setHandoffThreshold] = useState(agent?.handoff_threshold ?? 0.5);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await onSubmit({
      name,
      welcome_message: welcomeMessage,
      system_prompt: systemPrompt || undefined,
      temperature,
      handoff_threshold: handoffThreshold,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>基本信息</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">Agent 名称</Label>
            <Input
              id="name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="例如：智能客服助手"
              required
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="welcome">欢迎语</Label>
            <Textarea
              id="welcome"
              value={welcomeMessage}
              onChange={(e) => setWelcomeMessage(e.target.value)}
              placeholder="访客打开对话时显示的欢迎语"
              rows={2}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Prompt 配置</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            <Label htmlFor="prompt">System Prompt</Label>
            <Textarea
              id="prompt"
              value={systemPrompt}
              onChange={(e) => setSystemPrompt(e.target.value)}
              placeholder="定义AI的角色、行为准则和回答风格..."
              className="font-mono text-sm min-h-[160px]"
              rows={6}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>模型参数</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>温度 (Temperature)</Label>
              <span className="text-sm font-mono text-muted-foreground">{temperature.toFixed(1)}</span>
            </div>
            <Slider
              value={[temperature]}
              onValueChange={([v]) => setTemperature(v)}
              min={0}
              max={2}
              step={0.1}
            />
            <p className="text-xs text-muted-foreground">
              值越低回答越确定，值越高回答越有创意
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label>转人工阈值</Label>
              <span className="text-sm font-mono text-muted-foreground">{handoffThreshold.toFixed(1)}</span>
            </div>
            <Slider
              value={[handoffThreshold]}
              onValueChange={([v]) => setHandoffThreshold(v)}
              min={0}
              max={1}
              step={0.05}
            />
            <p className="text-xs text-muted-foreground">
              AI 置信度低于此值时自动转人工客服
            </p>
          </div>
        </CardContent>
        <CardFooter className="justify-end gap-3">
          <Button type="submit" disabled={isLoading || !name}>
            {isLoading ? "保存中..." : agent ? "保存修改" : "创建 Agent"}
          </Button>
        </CardFooter>
      </Card>
    </form>
  );
}
