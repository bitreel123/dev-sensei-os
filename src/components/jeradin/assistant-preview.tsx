import { useEffect, useRef, useState } from "react";
import type { UIMessage } from "ai";
import { nanoid } from "nanoid";
import {
  Activity,
  ArrowRight,
  Check,
  Copy,
  FlaskConical,
  MessageSquareText,
  Microscope,
  Pencil,
  Plus,
  Send,
  ShieldCheck,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Conversation,
  ConversationContent,
  ConversationEmptyState,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import {
  Message,
  MessageContent,
  MessageResponse,
  MessageActions,
  MessageAction,
} from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputTextarea,
  PromptInputFooter,
  PromptInputSubmit,
} from "@/components/ai-elements/prompt-input";
import robot from "@/assets/assistant-robot.png.asset.json";
import { useServerFn } from "@tanstack/react-start";
import { Link } from "@tanstack/react-router";
import { askResearchAssistant } from "@/lib/assistant.functions";
import { useAuth } from "@/hooks/use-auth";
import type { AssistantSource } from "@/lib/assistant";

type AssistantChat = {
  id: string;
  title: string;
  messages: UIMessage[];
  sources: Record<string, AssistantSource[]>;
  updatedAt: number;
};

const prompts = [
  "Compare recent malaria research on liver-stage and blood-stage infection. Identify the organs involved, study designs, sample sizes, reported outcomes, disagreements between studies, and important evidence limitations.",
  "Explain how HER2-positive breast cancer develops and progresses. Connect molecular mechanisms to tissue effects, compare major treatment classes and resistance mechanisms, and distinguish established evidence from emerging research.",
  "Analyse how respiratory viruses can affect the lungs and other organs. Compare viral entry, immune responses, reported complications and recovery evidence, with attention to differences between viruses and study populations.",
  "Review current diabetes research across insulin resistance, pancreatic function, kidney disease and cardiovascular outcomes. Compare study designs and endpoints, and explain which findings are observational or causal.",
];
const quickPrompts = [
  "Compare dengue and malaria transmission, affected organs, diagnostic markers, treatment evidence and unresolved research questions without conflating findings between the two diseases.",
  "Assess tuberculosis drug-resistance research: mechanisms, study populations, diagnostic methods, reported treatment outcomes and limitations that affect comparison across publications.",
  "Explain Alzheimer’s disease evidence across brain regions, protein pathology, imaging findings, cognitive outcomes and treatment research, separating associations from demonstrated causes.",
  "Compare antimicrobial-resistance mechanisms across bacteria, including study methods, clinical implications, surveillance outcomes and gaps that prevent reliable cross-study conclusions.",
];

function createChat(): AssistantChat {
  return { id: nanoid(10), title: "New chat", messages: [], sources: {}, updatedAt: Date.now() };
}
function messageText(message: UIMessage) {
  return message.parts.flatMap(part => part.type === "text" ? [part.text] : []).join("\n");
}
function promptTitle(text: string) {
  const clean = text.replace(/\s+/g, " ").trim();
  return clean.length > 52 ? `${clean.slice(0, 52)}…` : clean;
}

const SIGN_IN_TO_ASK = "Sign in to ask the research assistant.";

export function AssistantPreview() {
  const [chats, setChats] = useState<AssistantChat[]>(() => [createChat()]);
  const [activeId, setActiveId] = useState(chats[0]?.id ?? "");
  const [draft, setDraft] = useState("");
  const [notice, setNotice] = useState("");
  const [copiedId, setCopiedId] = useState("");
  const [editingMessageId, setEditingMessageId] = useState("");
  const [renamingId, setRenamingId] = useState("");
  const [renameValue, setRenameValue] = useState("");
  const [pendingChat, setPendingChat] = useState("");
  const ask = useServerFn(askResearchAssistant);
  const auth = useAuth();
  const textarea = useRef<HTMLTextAreaElement>(null);
  const activeChat = chats.find(chat => chat.id === activeId) ?? chats[0];

  useEffect(() => { textarea.current?.focus({ preventScroll: true }); }, [activeId]);

  const updateChat = (id: string, update: (chat: AssistantChat) => AssistantChat) => {
    setChats(current => current.map(chat => chat.id === id ? update(chat) : chat));
  };
  const selectChat = (id: string) => {
    setActiveId(id);
    setDraft("");
    setEditingMessageId("");
    setNotice("");
  };
  const startNewChat = () => {
    const chat = createChat();
    setChats(current => [chat, ...current]);
    selectChat(chat.id);
  };
  const deleteChat = (id: string) => {
    setChats(current => {
      const remaining = current.filter(chat => chat.id !== id);
      if (remaining.length) {
        if (id === activeId) setActiveId(remaining[0]!.id);
        return remaining;
      }
      const replacement = createChat();
      setActiveId(replacement.id);
      return [replacement];
    });
    setDraft("");
    setEditingMessageId("");
  };
  const renameChat = (id: string) => {
    const title = renameValue.trim();
    if (title) updateChat(id, chat => ({ ...chat, title: title.slice(0, 80), updatedAt: Date.now() }));
    setRenamingId("");
    setRenameValue("");
  };
  const fillPrompt = (text: string) => {
    setDraft(text);
    setEditingMessageId("");
    setNotice("");
    textarea.current?.focus({ preventScroll: true });
  };
  const editMessage = (message: UIMessage) => {
    setEditingMessageId(message.id);
    setDraft(messageText(message));
    setNotice("Editing your prompt. Saving it asks the question again and replaces the answers after it.");
    textarea.current?.focus({ preventScroll: true });
  };
  const copyMessage = async (message: UIMessage) => {
    try {
      await navigator.clipboard.writeText(messageText(message));
      setCopiedId(message.id);
    } catch {
      setNotice("Copy is unavailable in this browser.");
    }
  };
  const answer = async (chatId: string, base: UIMessage[], question: string) => {
    setPendingChat(chatId);
    setNotice("");
    try {
      const history = base.slice(0, -1).slice(-6).map(m => ({ role: m.role === "assistant" ? "assistant" as const : "user" as const, text: messageText(m).slice(0, 6000) }));
      const reply = await ask({ data: { question, history } });
      if (reply.error || !reply.answer) { setNotice(reply.error ?? "The assistant could not answer right now."); return; }
      const message: UIMessage = { id: nanoid(12), role: "assistant", parts: [{ type: "text", text: reply.answer }] };
      updateChat(chatId, chat => ({ ...chat, updatedAt: Date.now(), messages: [...chat.messages, message], sources: { ...chat.sources, [message.id]: reply.sources } }));
    } catch (error) {
      setNotice(error instanceof Error && /unauthorized/i.test(error.message) ? SIGN_IN_TO_ASK : "The assistant could not answer right now. Please try again.");
    } finally {
      setPendingChat("");
    }
  };
  const sendPrompt = () => {
    const text = draft.trim();
    if (!text || !activeChat || pendingChat) return;
    if (!auth.loading && !auth.user) { setNotice(SIGN_IN_TO_ASK); return; }
    let base: UIMessage[];
    if (editingMessageId) {
      const index = activeChat.messages.findIndex(message => message.id === editingMessageId);
      base = [...activeChat.messages.slice(0, Math.max(index, 0)), { id: editingMessageId, role: "user", parts: [{ type: "text", text }] }];
    } else {
      base = [...activeChat.messages, { id: nanoid(12), role: "user", parts: [{ type: "text", text }] }];
    }
    updateChat(activeChat.id, chat => ({
      ...chat,
      title: chat.title === "New chat" ? promptTitle(text) : chat.title,
      updatedAt: Date.now(),
      messages: base,
    }));
    setDraft("");
    setEditingMessageId("");
    void answer(activeChat.id, base, text);
    textarea.current?.focus({ preventScroll: true });
  };

  if (!activeChat) return null;
  return <div className="jd-assistant-page">
    <div className="jd-assistant-layout">
      <aside className="jd-chat-history" aria-label="Temporary chat history">
        <div className="jd-chat-history-head"><h2>Chat history</h2><Button size="sm" onClick={startNewChat}><Plus />New chat</Button></div>
        <small>Available until this page reloads</small>
        <div className="jd-chat-history-list">
          {chats.map(chat => <div key={chat.id} className={`jd-chat-history-row ${chat.id === activeId ? "is-active" : ""}`}>
            {renamingId === chat.id ? <form onSubmit={event => { event.preventDefault(); renameChat(chat.id); }}><input autoFocus value={renameValue} maxLength={80} onChange={event => setRenameValue(event.target.value)} aria-label="Chat name" /><Button type="submit" size="icon" variant="ghost" aria-label="Save chat name"><Check /></Button><Button type="button" size="icon" variant="ghost" aria-label="Cancel renaming" onClick={() => setRenamingId("")}><X /></Button></form> : <>
              <button type="button" className="jd-chat-select" aria-current={chat.id === activeId ? "page" : undefined} onClick={() => selectChat(chat.id)}><MessageSquareText /><span>{chat.title}</span><small>{chat.messages.length} {chat.messages.length === 1 ? "prompt" : "prompts"}</small></button>
              <div className="jd-chat-row-actions"><Button size="icon" variant="ghost" aria-label={`Rename ${chat.title}`} onClick={() => { setRenamingId(chat.id); setRenameValue(chat.title); }}><Pencil /></Button><Button size="icon" variant="ghost" aria-label={`Delete ${chat.title}`} onClick={() => deleteChat(chat.id)}><Trash2 /></Button></div>
            </>}
          </div>)}
        </div>
      </aside>

      <section className="jd-assistant-main" aria-label="Jeradin AI Assistant">
        <header className="jd-assistant-heading">
          <img src={robot.url} alt="Jeradin biomedical assistant" />
          <div><h1>Jeradin AI Assistant</h1><p>Your biomedical research companion</p></div>
          <Activity className="jd-assistant-wave" aria-hidden="true" />
        </header>
        {activeChat.messages.length === 0 && <>
          <div className="jd-assistant-welcome">
            <img className="jd-assistant-portrait" src={robot.url} alt="Biomedical robot holding an educational hologram" />
            <div className="jd-assistant-greeting"><h2>Start a new conversation</h2><p>Ask a detailed question about biomedical research, diseases and the human body.</p><small>Specify the evidence, comparisons, organs, outcomes and limitations you want examined.</small></div>
          </div>
          <div className="jd-assistant-suggestions">{prompts.map(prompt => <Button variant="outline" key={prompt} onClick={() => fillPrompt(prompt)}><Microscope /><span>{prompt}</span></Button>)}</div>
        </>}
        <Conversation className="jd-assistant-conversation" initial={false} resize="instant">
          <ConversationContent className="jd-assistant-transcript">
            {activeChat.messages.length === 0 ? <ConversationEmptyState title="No prompts in this chat yet" description="Write an in-depth research question below or choose a detailed prompt." /> : activeChat.messages.map(message => <Message key={message.id} from={message.role} className={`jd-assistant-message jd-assistant-message-${message.role}`}>
              <MessageContent className="jd-assistant-message-content">{message.parts.map((part, index) => part.type === "text" ? <MessageResponse key={index}>{part.text}</MessageResponse> : null)}</MessageContent>
              {message.role === "assistant" && (activeChat.sources[message.id]?.length ?? 0) > 0 && <div className="jd-assistant-sources"><h3>Sources</h3><ol>{activeChat.sources[message.id]!.map(src => <li key={src.n}><span>[{src.n}]</span> {src.evidenceId ? <Link to="/evidence/$id" params={{ id: src.evidenceId }}>{src.title}</Link> : <a href={src.url} target="_blank" rel="noreferrer">{src.title}</a>}<small>{[src.journal, src.year].filter(Boolean).join(" · ")}</small></li>)}</ol></div>}
              <MessageActions className="jd-assistant-actions">{message.role === "user" && <Button size="sm" variant="outline" onClick={() => editMessage(message)} disabled={!!pendingChat}><Pencil />Edit prompt</Button>}<MessageAction tooltip={copiedId === message.id ? "Copied" : message.role === "user" ? "Copy prompt" : "Copy answer"} onClick={() => { void copyMessage(message); }}>{copiedId === message.id ? <Check /> : <Copy />}</MessageAction></MessageActions>
            </Message>)}
            {pendingChat === activeChat.id && <p role="status" className="jd-assistant-thinking">Searching open research and writing a cited answer…</p>}
          </ConversationContent>
          <ConversationScrollButton aria-label="Scroll to latest message" />
        </Conversation>
        <div className="jd-assistant-composer">
          <PromptInput onSubmit={sendPrompt}>
            <PromptInputTextarea ref={textarea} value={draft} onChange={event => setDraft(event.target.value)} placeholder="Ask an in-depth question about evidence, diseases or the human body…" aria-label="Ask Jeradin AI" />
            <PromptInputFooter><span><ShieldCheck />Research and education only</span><div className="jd-assistant-submit-actions">{editingMessageId && <Button type="button" variant="ghost" size="sm" onClick={() => { setEditingMessageId(""); setDraft(""); setNotice(""); }}>Cancel edit</Button>}<PromptInputSubmit aria-label={editingMessageId ? "Save edited prompt" : "Send question"} disabled={!draft.trim() || !!pendingChat}><Send /></PromptInputSubmit></div></PromptInputFooter>
          </PromptInput>
          {notice && <p className="jd-assistant-notice" role="status">{notice}{notice === SIGN_IN_TO_ASK && <> <Link to="/login" className="underline">Sign in</Link></>}</p>}
          <p className="jd-assistant-disclaimer">Answers are drawn from open-access research and cite their sources. Chats clear on reload. For research and education, not medical advice.</p>
        </div>
      </section>

      <aside className="jd-assistant-rail" aria-label="In-depth research prompts">
        <section className="jd-assistant-quick"><h2><Microscope />In-depth prompts</h2>{quickPrompts.map(prompt => <Button variant="ghost" key={prompt} onClick={() => fillPrompt(prompt)}><span>{prompt}</span><ArrowRight /></Button>)}</section>
        <section className="jd-assistant-capabilities"><h2><FlaskConical />Research tools</h2><ul>{["Search scientific evidence", "Compare complete reports", "Connect findings to anatomy", "Cite supporting passages", "Build structured exports"].map(capability => <li key={capability}><Check />{capability}</li>)}</ul></section>
      </aside>
    </div>
  </div>;
}
