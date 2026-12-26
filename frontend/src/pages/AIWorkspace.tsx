
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import ReactMarkdown from "react-markdown";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Square,
  BookOpen,
  ChevronDown,
  FileText,
  Folder,
  Languages,
  Menu,
  MessageCircle,
  MoreHorizontal,
  PenLine,
  Plus,
  Search,
  Sparkles,
  WandSparkles,
  X,
  Save,
  Clock3,
  FilePlus2,
  BookMarked,
} from "lucide-react";

import type {
  Project,
  Conversation,
  ChatMessage as SavedChatMessage,
  CreativeDocument,
  DocumentType,
} from "../services/api";

import {
  createConversation,
  getConversations,
  getMessages,
  sendMessage,
  generateAIResponse,
  getDocuments,
  createDocument,
  updateDocument,
  renameConversation,
  deleteConversation,
} from "../services/api";

import BibbleMuse, { type MuseMood } from "../components/BibbleMuse";
import { ConfirmDialog } from "../components/ConfirmDialog";
import { useToast } from "../components/Toast";
import "../components/WritingTools.css";
import { SELECTION_TOOLS, STARTERS } from "../components/writingPrompts";
import "./AIWorkspace.css";

const WORD_GOALS = [250, 500, 1000, 2000];

interface AIWorkspaceProps {
  onBackToDashboard?: () => void;
  onBackToProjects?: () => void;
  onOpenProjects?: () => void;
  onOpenTemplates?: () => void;
  initialPrompt?: string;
  project?: Project | null;
  userName?: string;
  userEmail?: string;
}

type WorkspaceMode = "chat" | "writing";

type SaveStatus = "saved" | "saving" | "error" | "unsaved";

interface DocumentDraft {
  id: string;
  title: string;
  content: string;
  version: number;
}

function sameDocumentText(
  first: DocumentDraft | null,
  second: DocumentDraft | null
) {
  return Boolean(
    first &&
    second &&
    first.id === second.id &&
    first.title === second.title &&
    first.content === second.content
  );
}

const tools = [
  {
    name: "Refine writing",
    description: "Improve clarity and flow",
    icon: WandSparkles,
  },
  {
    name: "Rewrite",
    description: "Explore another expression",
    icon: PenLine,
  },
  {
    name: "Translate",
    description: "Move between languages",
    icon: Languages,
  },
  {
    name: "Explain metaphors",
    description: "Discover deeper meanings",
    icon: BookOpen,
  },
];

const documentTypes: {
  label: string;
  value: DocumentType;
}[] = [
  { label: "Story", value: "story" },
  { label: "Poem", value: "poem" },
  { label: "Song", value: "song" },
  { label: "Screenplay", value: "screenplay" },
  { label: "Notes", value: "notes" },
  { label: "Other", value: "other" },
];

const toolActions: Record<string, string> = {
  "Refine writing": "refine",
  Rewrite: "rewrite",
  Translate: "translate",
  "Explain metaphors": "explain_metaphors",
};

function getDocumentType(projectType?: string): DocumentType {
  const value = (projectType || "").toLowerCase();

  if (value.includes("poem")) return "poem";
  if (value.includes("song") || value.includes("music")) return "song";
  if (value.includes("screen")) return "screenplay";
  if (value.includes("story")) return "story";

  return "other";
}

function formatDate(value?: string) {
  if (!value) return "";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "";

  return date.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
  });
}

export default function AIWorkspace({
  onBackToDashboard,
  onBackToProjects,
  onOpenProjects,
  onOpenTemplates,
  initialPrompt = "",
  project = null,
    userName = "Creator",
  userEmail = "",
}: AIWorkspaceProps) {
  const { showToast } = useToast();
  const [prompt, setPrompt] = useState(initialPrompt);
  const [requestedAction, setRequestedAction] = useState("chat");
  const [wordGoal, setWordGoal] = useState(500);
  const [isTyping, setIsTyping] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [pendingDeleteConversation, setPendingDeleteConversation] =
    useState<Conversation | null>(null);
  const typingTimerRef = useRef<number | null>(null);
  const savedTimerRef = useRef<number | null>(null);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showTools, setShowTools] = useState(false);

  const [mode, setMode] = useState<WorkspaceMode>("chat");

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeConversation, setActiveConversation] =
    useState<Conversation | null>(null);
  const [conversationMenuId, setConversationMenuId] = useState<string | null>(null);
  const [renamingConversationId, setRenamingConversationId] = useState<string | null>(null);
  const [conversationRenameTitle, setConversationRenameTitle] = useState("");
  const [isManagingConversation, setIsManagingConversation] = useState(false);

  const [messages, setMessages] = useState<SavedChatMessage[]>([]);
  const [replacingId, setReplacingId] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [chatQuery, setChatQuery] = useState("");
  const [toolsCollapsed, setToolsCollapsed] = useState(false);
  const searchRef = useRef<HTMLInputElement | null>(null);

  // Wait for the mobile menu to slide in before focusing the search box.
  useEffect(() => {
    if (!searchOpen) return;
    const timer = window.setTimeout(() => searchRef.current?.focus(), 280);
    return () => window.clearTimeout(timer);
  }, [searchOpen]);

  const closeSearch = () => {
    setSearchOpen(false);
    setChatQuery("");
  };

  const shownConversations = conversations.filter((item) =>
    item.title.toLowerCase().includes(chatQuery.trim().toLowerCase())
  );
  const shownMessages = messages.filter((item) => item.id !== replacingId);

  const [streamingText, setStreamingText] = useState("");
const [generationStatus, setGenerationStatus] = useState<
  "thinking" | "creating" | null
>(null);

  const [isLoadingConversations, setIsLoadingConversations] =
    useState(true);
  const [isLoadingMessages, setIsLoadingMessages] = useState(false);
  const [isSending, setIsSending] = useState(false);

  const [documents, setDocuments] = useState<CreativeDocument[]>([]);
  const [activeDocument, setActiveDocument] =
    useState<CreativeDocument | null>(null);

  const [documentTitle, setDocumentTitle] = useState("");
  const [documentContent, setDocumentContent] = useState("");
  const [isSwitchingDocument, setIsSwitchingDocument] = useState(false);

  const [isLoadingDocuments, setIsLoadingDocuments] = useState(true);
  const [isCreatingDocument, setIsCreatingDocument] = useState(false);

  const [saveStatus, setSaveStatus] = useState<SaveStatus>("saved");
  const [error, setError] = useState("");

  const abortRef = useRef<AbortController | null>(null);
  const [selection, setSelection] = useState({ start: 0, end: 0 });
  const [preview, setPreview] = useState<{
    documentId: string;
    start: number;
    end: number;
    original: string;
    result: string;
    done: boolean;
  } | null>(null);

  // Keep the newest message in view unless the reader has scrolled up.
  const messageListRef = useRef<HTMLDivElement | null>(null);
  const composerRef = useRef<HTMLTextAreaElement | null>(null);
  const followRef = useRef(true);
  const [showJump, setShowJump] = useState(false);

  const scrollToLatest = () => {
    followRef.current = true;
    setShowJump(false);
    const list = messageListRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  };

  const handleMessageScroll = () => {
    const list = messageListRef.current;
    if (!list) return;
    const atBottom =
      list.scrollHeight - list.scrollTop - list.clientHeight < 80;
    followRef.current = atBottom;
    setShowJump(!atBottom);
  };

  useLayoutEffect(() => {
    const list = messageListRef.current;
    if (list && followRef.current) list.scrollTop = list.scrollHeight;
  }, [messages, streamingText, generationStatus, isLoadingMessages, mode]);

  // Grow the message box with its text (CSS caps the height).
  useLayoutEffect(() => {
    const box = composerRef.current;
    if (!box) return;
    box.style.height = "auto";
    box.style.height = `${box.scrollHeight}px`;
  }, [prompt, mode]);

  // Stop any running reply when leaving the workspace.
  useEffect(() => () => {
    abortRef.current?.abort();
    if (typingTimerRef.current !== null) window.clearTimeout(typingTimerRef.current);
    if (savedTimerRef.current !== null) window.clearTimeout(savedTimerRef.current);
  }, []);

  const signalTyping = () => {
    setIsTyping(true);
    if (typingTimerRef.current !== null) window.clearTimeout(typingTimerRef.current);
    typingTimerRef.current = window.setTimeout(() => setIsTyping(false), 1200);
  };

  const museMood: MuseMood = generationStatus
    ? "thinking"
    : justSaved
      ? "saved"
      : error
        ? "error"
        : isTyping
          ? mode === "writing"
            ? "curious"
            : "attentive"
          : "idle";

  const wordCount = documentContent.trim()
    ? documentContent.trim().split(/\s+/).length
    : 0;
  const goalProgress = Math.min(1, wordCount / wordGoal);
  const ringRadius = 8;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - goalProgress);

  const savePromiseRef = useRef<Promise<boolean> | null>(null);
  const editVersionRef = useRef(0);
  const activeDocumentIdRef = useRef<string | null>(null);
  const draftRef = useRef<DocumentDraft | null>(null);
  const savedDraftRef = useRef<DocumentDraft | null>(null);
  const mountedRef = useRef(false);
  const navigationLockRef = useRef(false);
  const autoSendStartedRef = useRef(false);
  const documentEditorRef = useRef<HTMLTextAreaElement | null>(null);

  const isProjectWorkspace = Boolean(project);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    const warnBeforeDiscard = (event: BeforeUnloadEvent) => {
      if (!sameDocumentText(draftRef.current, savedDraftRef.current)) {
        event.preventDefault();
        event.returnValue = "";
      }
    };

    window.addEventListener("beforeunload", warnBeforeDiscard);
    return () => {
      window.removeEventListener("beforeunload", warnBeforeDiscard);
    };
  }, []);

  // Load conversations.
  useEffect(() => {
    let isMounted = true;

    async function loadConversations() {
      setIsLoadingConversations(true);

      try {
        const result = await getConversations(project?.id ?? null);

        if (isMounted) {
          setConversations(result);
        }
      } catch (err) {
        if (isMounted) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load conversations."
          );
        }
      } finally {
        if (isMounted) {
          setIsLoadingConversations(false);
        }
      }
    }

    loadConversations();

    return () => {
      isMounted = false;
    };
  }, [project?.id]);

  // Load saved creative documents.
  useEffect(() => {
    let isMounted = true;

    async function loadDocuments() {
      setIsLoadingDocuments(true);

      try {
        const result = await getDocuments(project?.id ?? null);

        if (isMounted) {
          setDocuments(result);
        }
      } catch (err) {
        if (isMounted) {
          setError(
            err instanceof Error
              ? err.message
              : "Unable to load your documents."
          );
        }
      } finally {
        if (isMounted) {
          setIsLoadingDocuments(false);
        }
      }
    }

    loadDocuments();

    return () => {
      isMounted = false;
    };
  }, [project?.id]);

  const saveDocumentDraft = useCallback(async (documentId: string): Promise<boolean> => {
    while (savePromiseRef.current) {
      const currentSave = savePromiseRef.current;
      if (!(await currentSave)) return false;
      if (savePromiseRef.current === currentSave) {
        savePromiseRef.current = null;
      }
    }

    const saveOperation = async (): Promise<boolean> => {
      while (true) {
        const draft = draftRef.current;
        if (!draft || draft.id !== documentId) return false;
        if (sameDocumentText(draft, savedDraftRef.current)) return true;

        if (
          mountedRef.current &&
          activeDocumentIdRef.current === documentId
        ) {
          setSaveStatus("saving");
        }

        let updated: CreativeDocument;
        try {
          updated = await updateDocument(documentId, {
            title: draft.title.trim() || "Untitled document",
            content: draft.content,
          });
        } catch (saveError) {
          if (
            mountedRef.current &&
            activeDocumentIdRef.current === documentId
          ) {
            setSaveStatus("error");
            setError(
              saveError instanceof Error
                ? `Could not save your document: ${saveError.message}`
                : "Could not save your document. Your edits are still here."
            );
          }
          return false;
        }

        savedDraftRef.current = { ...draft };

        if (mountedRef.current) {
          setDocuments((current) =>
            current.map((item) =>
              item.id === updated.id ? updated : item
            )
          );
        }

        const latestDraft = draftRef.current;
        if (!latestDraft || latestDraft.id !== documentId) return true;
        if (latestDraft.version !== draft.version) continue;

        if (
          mountedRef.current &&
          activeDocumentIdRef.current === documentId
        ) {
          setActiveDocument(updated);
          setDocumentTitle(updated.title);
          setDocumentContent(updated.content);
          setSaveStatus("saved");
          setError("");
          setJustSaved(true);
          showToast("Document saved", "success");
          if (savedTimerRef.current !== null) window.clearTimeout(savedTimerRef.current);
          savedTimerRef.current = window.setTimeout(() => setJustSaved(false), 1900);
        }
        return true;
      }
    };

    const pendingSave = saveOperation();
    savePromiseRef.current = pendingSave;
    try {
      return await pendingSave;
    } finally {
      if (savePromiseRef.current === pendingSave) {
        savePromiseRef.current = null;
      }
    }
  }, []);

  const withDocumentSave = async (navigate: () => void) => {
    if (navigationLockRef.current) return false;

    navigationLockRef.current = true;
    setIsSwitchingDocument(true);
    try {
      const currentDocumentId = activeDocumentIdRef.current;
      if (
        currentDocumentId &&
        !(await saveDocumentDraft(currentDocumentId))
      ) {
        return false;
      }

      if (!mountedRef.current) return false;
      navigate();
      return true;
    } finally {
      navigationLockRef.current = false;
      if (mountedRef.current) setIsSwitchingDocument(false);
    }
  };

  const activateDocument = (document: CreativeDocument) => {
    setSelection({ start: 0, end: 0 });
    setPreview(null);
    const version = editVersionRef.current + 1;
    editVersionRef.current = version;
    const draft: DocumentDraft = {
      id: document.id,
      title: document.title,
      content: document.content,
      version,
    };

    activeDocumentIdRef.current = document.id;
    draftRef.current = draft;
    savedDraftRef.current = { ...draft };
    setActiveDocument(document);
    setDocumentTitle(document.title);
    setDocumentContent(document.content);
    setSaveStatus("saved");
    setError("");
    setMode("writing");
    setMobileMenuOpen(false);
  };

  const handleBack = () => {
    void withDocumentSave(() => {
      if (isProjectWorkspace && onBackToProjects) {
        onBackToProjects();
      } else {
        onBackToDashboard?.();
      }
    });
  };

  // Open a saved conversation.
  const handleOpenConversation = async (
    conversation: Conversation
  ) => {
    if (isSending) return;

    closeSearch();
    setMode("chat");
    followRef.current = true;
    setShowJump(false);
    setActiveConversation(conversation);
    setMessages([]);
    setPrompt("");
    setRequestedAction("chat");
    setError("");
    setMobileMenuOpen(false);
    setIsLoadingMessages(true);

    try {
      const savedMessages = await getMessages(conversation.id);
      setMessages(savedMessages);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Unable to load this conversation."
      );
    } finally {
      setIsLoadingMessages(false);
    }
  };

  const handleNewConversation = () => {
    if (isSending) return;

    setMode("chat");
    setShowJump(false);
    followRef.current = true;
    setActiveConversation(null);
    setMessages([]);
    setPrompt("");
    setRequestedAction("chat");
    setError("");
    setMobileMenuOpen(false);
  };

  // Rename a conversation and update the sidebar after the API succeeds.
  const handleRenameConversation = async (conversationId: string) => {
    const trimmedTitle = conversationRenameTitle.trim();
    if (!trimmedTitle || isManagingConversation) return;

    setIsManagingConversation(true);
    setError("");

    try {
      const updatedConversation = await renameConversation(
        conversationId,
        trimmedTitle
      );

      setConversations((current) =>
        current.map((item) =>
          item.id === conversationId ? updatedConversation : item
        )
      );

      setActiveConversation((current) =>
        current?.id === conversationId ? updatedConversation : current
      );

      setRenamingConversationId(null);
      setConversationRenameTitle("");
      setConversationMenuId(null);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to rename this conversation."
      );
    } finally {
      setIsManagingConversation(false);
    }
  };

  // Open the in-app confirmation dialog before deleting a conversation.
  const handleDeleteConversation = (conversation: Conversation) => {
    if (isManagingConversation) return;
    setConversationMenuId(null);
    setPendingDeleteConversation(conversation);
  };

  const confirmDeleteConversation = async () => {
    const conversation = pendingDeleteConversation;
    if (!conversation || isManagingConversation) return;

    setIsManagingConversation(true);
    setError("");

    try {
      await deleteConversation(conversation.id);

      setConversations((current) =>
        current.filter((item) => item.id !== conversation.id)
      );

      if (activeConversation?.id === conversation.id) {
        setActiveConversation(null);
        setMessages([]);
        setPrompt("");
        setStreamingText("");
        setGenerationStatus(null);
        setMode("chat");
      }

      setConversationMenuId(null);
      setRenamingConversationId(null);
      setConversationRenameTitle("");
      setPendingDeleteConversation(null);
      showToast(`Deleted "${conversation.title}"`, "info");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Unable to delete this conversation."
      );
      showToast("Could not delete conversation", "error");
    } finally {
      setIsManagingConversation(false);
    }
  };

  // Save a chat message.
// Save the user message and generate an AI response.

const handleSend = useCallback(async (
  promptOverride?: string,
  automatic = false,
  onText?: (chunk: string) => void,
  replace?: SavedChatMessage
): Promise<boolean> => {
  const trimmedPrompt = (promptOverride ?? prompt).trim();
  if (!automatic) autoSendStartedRef.current = true;
  const actionToSend = replace
    ? typeof replace.metadata?.action === "string"
      ? replace.metadata.action
      : "chat"
    : requestedAction;

  if (!trimmedPrompt || isSending || isLoadingMessages) return false;

  const controller = new AbortController();
  abortRef.current = controller;
  followRef.current = true;
  setShowJump(false);

  setIsSending(true);
  setError("");
  setStreamingText("");
  setGenerationStatus(null);

  let partialText = "";
  let conversation = activeConversation;
  setReplacingId(replace?.id ?? null);

  try {

    if (!conversation) {
      conversation = await createConversation({
        title: trimmedPrompt.slice(0, 60),
        project_id: project?.id ?? null,
        language: "auto",
        mood: null,
      });

      setActiveConversation(conversation);

      setConversations((current) => [
        conversation!,
        ...current.filter((item) => item.id !== conversation!.id),
      ]);
    }

    const lastMessage = messages[messages.length - 1];
    const alreadySaved =
      Boolean(replace) ||
      (lastMessage?.role === "user" &&
        lastMessage.content.trim() === trimmedPrompt);

    if (!alreadySaved) {
      const savedMessage = await sendMessage(conversation.id, {
        role: "user",
        content: trimmedPrompt,
        metadata: {},
      });

      setMessages((current) => [...current, savedMessage]);
    }

    if (promptOverride === undefined) {
      setPrompt("");
    }

    setGenerationStatus("thinking");

    const completedMessage = await generateAIResponse(
      conversation.id,
      trimmedPrompt,
      actionToSend,
      (chunk) => {
        partialText += chunk;
        setGenerationStatus("creating");
        setStreamingText((current) => current + chunk);
        onText?.(chunk);
      },
      controller.signal,
      replace?.id
    );

    setMessages((current) => [
      ...current.filter((item) => item.id !== replace?.id),
      completedMessage,
    ]);
    setStreamingText("");
    if (!replace) setRequestedAction("chat");
    return true;
  } catch (err) {
    if (controller.signal.aborted) {
      // Keep what was written before Stop. A stopped regeneration keeps the old reply.
      if (conversation && partialText.trim()) {
        try {
          const saved = await getMessages(conversation.id);
          if (!replace && saved[saved.length - 1]?.role === "user") {
            saved.push(
              await sendMessage(conversation.id, {
                role: "assistant",
                content: partialText,
                metadata: { action: actionToSend, stopped: true },
              })
            );
          }
          setMessages(saved);
        } catch {
          setError("The stopped reply could not be saved.");
        }
      }
      return false;
    }

    setError(
      err instanceof Error
        ? err.message
        : "Unable to generate an AI response."
    );

    if (partialText) {
      setError(
        "The response was interrupted. Please check your conversation before retrying."
      );
    }
    return false;
  } finally {
    setReplacingId(null);
    setStreamingText("");
    setGenerationStatus(null);
    setIsSending(false);
  }
}, [
  activeConversation,
  isLoadingMessages,
  isSending,
  messages,
  project,
  prompt,
  requestedAction,
]);

const handleSelectionTool = async (instruction: string) => {
  const { start, end } = selection;
  const original = documentContent.slice(start, end);
  if (!activeDocument || !original.trim() || isSending) return;

  const request = `${instruction} Reply with only the new text.\n\n${original}`;
  if (request.length > 12000) {
    setError("That selection is too long. Select a shorter passage.");
    return;
  }

  setMode("chat");
  setPreview({
    documentId: activeDocument.id,
    start,
    end,
    original,
    result: "",
    done: false,
  });
  const ok = await handleSend(request, false, (chunk) =>
    setPreview((p) => p && { ...p, result: p.result + chunk })
  );
  setPreview((p) => (ok && p ? { ...p, done: true } : null));
};

const applyPreview = () => {
  if (!preview) return;
  const { documentId, start, end, original, result } = preview;
  if (
    activeDocument?.id !== documentId ||
    documentContent.slice(start, end) !== original
  ) {
    setError("The text changed since you selected it. Select it again.");
  } else {
    handleContentChange(
      documentContent.slice(0, start) +
        result.trim() +
        documentContent.slice(end)
    );
    setSelection({ start: 0, end: 0 });
  }
  setPreview(null);
};

const insertIntoDocument = (text: string) => {
  if (!activeDocument) return;
  const at = documentEditorRef.current?.selectionEnd ?? documentContent.length;
  handleContentChange(
    documentContent.slice(0, at) +
      (at ? "\n\n" : "") +
      text +
      documentContent.slice(at)
  );
  showToast("Inserted into document", "success");
};

useEffect(() => {
  const submittedPrompt = initialPrompt.trim();
  if (
    !submittedPrompt ||
    isLoadingConversations ||
    autoSendStartedRef.current
  ) {
    return;
  }

  autoSendStartedRef.current = true;
  void handleSend(submittedPrompt, true);
}, [handleSend, initialPrompt, isLoadingConversations]);


  // Create a real document in the database.
  const handleCreateDocument = async () => {
    if (isCreatingDocument || navigationLockRef.current) return;

    navigationLockRef.current = true;
    setIsCreatingDocument(true);
    setIsSwitchingDocument(true);
    setError("");

    try {
      const currentDocumentId = activeDocumentIdRef.current;
      if (
        currentDocumentId &&
        !(await saveDocumentDraft(currentDocumentId))
      ) {
        return;
      }
      if (!mountedRef.current) return;

      const newDocument = await createDocument({
        title: "Untitled document",
        content: "",
        document_type: getDocumentType(project?.project_type),
        project_id: project?.id ?? null,
      });

      if (!mountedRef.current) return;
      setDocuments((current) => [newDocument, ...current]);
      activateDocument(newDocument);
    } catch (err) {
      if (mountedRef.current) {
        setError(
          err instanceof Error
            ? err.message
            : "Unable to create your document."
        );
      }
    } finally {
      navigationLockRef.current = false;
      if (mountedRef.current) {
        setIsCreatingDocument(false);
        setIsSwitchingDocument(false);
      }
    }
  };

  // Open an existing document.
  const handleOpenDocument = (document: CreativeDocument) => {
    if (activeDocumentIdRef.current === document.id) {
      setMode("writing");
      setMobileMenuOpen(false);
      return;
    }

    void withDocumentSave(() => activateDocument(document));
  };

  // Auto-save title and content after the user pauses typing.
  useEffect(() => {
    const documentId = activeDocument?.id;
    const draft = draftRef.current;
    if (!documentId || !draft || draft.id !== documentId) return;
    if (sameDocumentText(draft, savedDraftRef.current)) return;

    const timer = window.setTimeout(() => {
      void saveDocumentDraft(documentId);
    }, 900);

    return () => {
      window.clearTimeout(timer);
    };
  }, [
    activeDocument?.id,
    documentTitle,
    documentContent,
    saveDocumentDraft,
  ]);

  const handleTitleChange = (value: string) => {
    const version = ++editVersionRef.current;
    setDocumentTitle(value);
    setSaveStatus("unsaved");
    setError("");
    if (activeDocumentIdRef.current) {
      draftRef.current = {
        id: activeDocumentIdRef.current,
        title: value,
        content: documentContent,
        version,
      };
    }
  };

  const handleContentChange = (value: string) => {
    const version = ++editVersionRef.current;
    setDocumentContent(value);
    setSaveStatus("unsaved");
    setError("");
    signalTyping();
    if (activeDocumentIdRef.current) {
      draftRef.current = {
        id: activeDocumentIdRef.current,
        title: documentTitle,
        content: value,
        version,
      };
    }
  };

  const handleToolClick = (toolName: string) => {
    const editor = documentEditorRef.current;
    const selection =
      editor && editor.selectionEnd > editor.selectionStart
        ? editor.value.slice(editor.selectionStart, editor.selectionEnd).trim()
        : "";
    const documentText = documentContent.trim();
    const currentPrompt = prompt.trim();
    const source = selection || documentText || currentPrompt;

    if (source) {
      const sourceLabel = selection
        ? "Selected passage"
        : documentText
          ? "Document text"
          : "User-provided text";
      setPrompt(
        `${toolName}. Work only with the following ${sourceLabel.toLowerCase()} and preserve the author's voice:\n\n<writing>\n${source}\n</writing>`
      );
      setError("");
    } else {
      setPrompt(`${toolName}: `);
      setError("Add writing or a prompt for Bibble to work on.");
    }

    setRequestedAction(toolActions[toolName] || "chat");
    setMode("chat");
    setShowTools(false);
  };

  const documentCountLabel = isLoadingDocuments
    ? "Loading..."
    : `${documents.length} document${documents.length === 1 ? "" : "s"}`;

  const saveLabel = {
    saved: "All changes saved",
    saving: "Saving changes...",
    error: "Save failed — your edits are still here",
    unsaved: "Unsaved changes",
  }[saveStatus];

  return (
    <div className="workspace-page">
      {mobileMenuOpen && (
        <div
          className="workspace-mobile-overlay"
          onClick={() => {
            setMobileMenuOpen(false);
            closeSearch();
          }}
        />
      )}

      <aside
        className={`workspace-sidebar ${
          mobileMenuOpen ? "workspace-sidebar-open" : ""
        }`}
      >
        <div className="workspace-brand">
          <div className="workspace-brand-icon">
            <Sparkles size={22} />
          </div>

          <span>bibble</span>

          <button
            className="workspace-close-menu"
            onClick={() => {
              setMobileMenuOpen(false);
              closeSearch();
            }}
            aria-label="Close menu"
          >
            <X size={19} />
          </button>
        </div>

        <button
          className="workspace-new-chat"
          onClick={handleNewConversation}
        >
          <Plus size={17} />
          <span>New conversation</span>
        </button>

        <button
          className="workspace-new-chat"
          onClick={handleCreateDocument}
          disabled={isCreatingDocument || isSwitchingDocument}
          style={{ marginTop: 8, background: "#F3E6ED", color: "#99415F" }}
        >
          <FilePlus2 size={17} />
          <span>
            {isCreatingDocument ? "Creating..." : "New document"}
          </span>
        </button>

        <div className="workspace-nav-label">MENU</div>

        <nav className="workspace-nav">
          <button onClick={handleBack}>
            <ArrowLeft size={18} />
            <span>
              {isProjectWorkspace ? "My Projects" : "Dashboard"}
            </span>
          </button>

          <button
            onClick={() => {
              void withDocumentSave(() => {
                setMobileMenuOpen(false);
                if (isProjectWorkspace) {
                  onBackToProjects?.();
                } else {
                  onOpenProjects?.();
                }
              });
            }}
          >
            <Folder size={18} />
            <span>My Projects</span>
          </button>

          <button
            className={mode === "chat" ? "workspace-nav-active" : ""}
            onClick={() => setMode("chat")}
          >
            <Sparkles size={18} />
            <span>AI Companion</span>
          </button>

          <button
            className={mode === "writing" ? "workspace-nav-active" : ""}
            onClick={() => setMode("writing")}
          >
            <PenLine size={18} />
            <span>Writing Studio</span>
          </button>
                    <button
            onClick={() => {
                        void withDocumentSave(() => {
                          setMobileMenuOpen(false);
                          onOpenTemplates?.();
                        });
            }}
          >
            <FileText size={18} />
            <span>Templates</span>
          </button>

        </nav>

        <div className="workspace-recent-heading">
          <span>MY DOCUMENTS</span>
          <span style={{ fontSize: 11 }}>{documents.length}</span>
        </div>

        <div className="workspace-recent-list">
          {isLoadingDocuments ? (
            <div className="workspace-no-chats">
              <FileText size={17} />
              <span>Loading documents...</span>
            </div>
          ) : documents.length === 0 ? (
            <div className="workspace-no-chats">
              <FileText size={17} />
              <span>No documents yet</span>
            </div>
          ) : (
            documents.map((document) => (
              <button
                key={document.id}
                className={`workspace-no-chats ${
                  activeDocument?.id === document.id && mode === "writing"
                    ? "workspace-nav-active"
                    : ""
                }`}
                onClick={() => handleOpenDocument(document)}
                disabled={isSwitchingDocument}
                title={document.title}
              >
                <FileText size={17} />
                <span>{document.title}</span>
              </button>
            ))
          )}
        </div>

        <div className="workspace-recent-heading">
          <span>RECENT CHATS</span>
          <MoreHorizontal size={17} />
        </div>

        {searchOpen && (
          <input
            ref={searchRef}
            className="workspace-chat-search"
            type="search"
            value={chatQuery}
            onChange={(event) => setChatQuery(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Escape") closeSearch();
            }}
            placeholder="Search chat titles"
            aria-label="Search chat titles"
          />
        )}

        <div className="workspace-recent-list">
          {isLoadingConversations ? (
            <div className="workspace-no-chats">
              <MessageCircle size={17} />
              <span>Loading conversations...</span>
            </div>
          ) : conversations.length === 0 ? (
            <div className="workspace-no-chats">
              <MessageCircle size={17} />
              <span>No conversations yet</span>
            </div>
          ) : shownConversations.length === 0 ? (
            <div className="workspace-no-chats">
              <Search size={17} />
              <span>No matching chats</span>
            </div>
          ) : (
            shownConversations.map((conversation) => (
              <div
                key={conversation.id}
                style={{
                  position: "relative",
                  display: "flex",
                  alignItems: "center",
                  gap: 3,
                  width: "100%",
                }}
              >
                {renamingConversationId === conversation.id ? (
                  <form
                    onSubmit={(event) => {
                      event.preventDefault();
                      void handleRenameConversation(conversation.id);
                    }}
                    style={{
                      display: "flex",
                      flex: 1,
                      minWidth: 0,
                      gap: 5,
                      alignItems: "center",
                    }}
                  >
                    <input
                      autoFocus
                      value={conversationRenameTitle}
                      onChange={(event) => setConversationRenameTitle(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === "Escape") {
                          setRenamingConversationId(null);
                          setConversationRenameTitle("");
                          setConversationMenuId(null);
                        }
                      }}
                      aria-label="Conversation title"
                      maxLength={120}
                      style={{
                        width: "100%",
                        minWidth: 0,
                        padding: "7px 8px",
                        border: "1px solid #D8A8BC",
                        borderRadius: 8,
                        background: "#FFFCFA",
                        color: "#40333E",
                        font: "inherit",
                        outline: "none",
                      }}
                    />
                    <button
                      type="submit"
                      aria-label="Save conversation title"
                      disabled={!conversationRenameTitle.trim() || isManagingConversation}
                      style={{
                        border: 0,
                        borderRadius: 7,
                        padding: "7px 8px",
                        background: "#99415F",
                        color: "#fff",
                        cursor: "pointer",
                        flexShrink: 0,
                      }}
                    >
                      <Save size={15} />
                    </button>
                    <button
                      type="button"
                      aria-label="Cancel rename"
                      onClick={() => {
                        setRenamingConversationId(null);
                        setConversationRenameTitle("");
                        setConversationMenuId(null);
                      }}
                      style={{
                        border: 0,
                        background: "transparent",
                        color: "#847781",
                        padding: 5,
                        cursor: "pointer",
                        flexShrink: 0,
                      }}
                    >
                      <X size={15} />
                    </button>
                  </form>
                ) : (
                  <>
                    <button
                      className={`workspace-no-chats ${
                        activeConversation?.id === conversation.id && mode === "chat"
                          ? "workspace-nav-active"
                          : ""
                      }`}
                      onClick={() => {
                        setConversationMenuId(null);
                        handleOpenConversation(conversation);
                      }}
                      title={conversation.title}
                      disabled={isSending}
                      style={{ flex: 1, minWidth: 0 }}
                    >
                      <MessageCircle size={17} />
                      <span>{conversation.title}</span>
                    </button>

                    <button
                      type="button"
                      aria-label={`Options for ${conversation.title}`}
                      title="Conversation options"
                      onClick={(event) => {
                        event.stopPropagation();
                        setConversationMenuId((current) =>
                          current === conversation.id ? null : conversation.id
                        );
                      }}
                      disabled={isManagingConversation}
                      style={{
                        border: "none",
                        background:
                          conversationMenuId === conversation.id
                            ? "#F3E6ED"
                            : "transparent",
                        color: "#8A7482",
                        borderRadius: 7,
                        padding: "7px 5px",
                        cursor: "pointer",
                        flexShrink: 0,
                      }}
                    >
                      <MoreHorizontal size={17} />
                    </button>

                    {conversationMenuId === conversation.id && (
                      <div
                        role="menu"
                        style={{
                          position: "absolute",
                          right: 3,
                          top: "calc(100% - 2px)",
                          zIndex: 30,
                          minWidth: 145,
                          padding: 5,
                          background: "#FFFCFA",
                          border: "1px solid #EEDBD3",
                          borderRadius: 10,
                          boxShadow: "0 8px 24px rgba(64, 51, 62, 0.14)",
                        }}
                      >
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setConversationRenameTitle(conversation.title);
                            setRenamingConversationId(conversation.id);
                            setConversationMenuId(null);
                          }}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 9,
                            width: "100%",
                            border: 0,
                            background: "transparent",
                            color: "#40333E",
                            padding: "9px 10px",
                            borderRadius: 7,
                            cursor: "pointer",
                            textAlign: "left",
                          }}
                        >
                          <PenLine size={15} />
                          Rename
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => void handleDeleteConversation(conversation)}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            gap: 9,
                            width: "100%",
                            border: 0,
                            background: "transparent",
                            color: "#B33C50",
                            padding: "9px 10px",
                            borderRadius: 7,
                            cursor: "pointer",
                            textAlign: "left",
                          }}
                        >
                          <X size={15} />
                          Delete
                        </button>
                      </div>
                    )}
                  </>
                )}
              </div>
            ))
          )}
        </div>

        <div className="workspace-sidebar-bottom">
          <div className="workspace-profile">
 <div className="workspace-avatar">
  {userName.trim().charAt(0).toUpperCase()}
</div>

<div className="workspace-profile-info">
  <strong>{userName}</strong>
  <span>{userEmail || "Bibble workspace"}</span>
</div>

            <MoreHorizontal size={18} />
          </div>
        </div>
      </aside>

      <main className="workspace-main">
        <header className="workspace-topbar">
          <div className="workspace-topbar-left">
            <button
              className="workspace-menu-button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={21} />
            </button>

            <div className="workspace-breadcrumb">
              <span>Workspace</span>
              <span className="workspace-breadcrumb-divider">/</span>

              <strong>
                {mode === "writing"
                  ? "Writing Studio"
                  : project?.title || "AI Companion"}
              </strong>
            </div>
          </div>

          <div className="workspace-topbar-actions">
            <button
              type="button"
              aria-label="Search chats"
              title="Search chats"
              aria-expanded={searchOpen}
              onClick={() => {
                if (searchOpen) {
                  closeSearch();
                  return;
                }
                setSearchOpen(true);
                setMobileMenuOpen(true);
              }}
            >
              <Search size={19} />
            </button>

            <button
              aria-label="New document"
              onClick={handleCreateDocument}
              disabled={isCreatingDocument || isSwitchingDocument}
            >
              <Plus size={20} />
            </button>
          </div>
        </header>

        {mode === "writing" ? (
          <section
            style={{
              display: "flex",
              flexDirection: "column",
              height: "100%",
              minHeight: 0,
              padding: "26px clamp(16px, 4vw, 48px)",
              background: "#FFFCFA",
              overflowY: "auto",
            }}
          >
            {!activeDocument ? (
              <div
                style={{
                  margin: "auto",
                  textAlign: "center",
                  maxWidth: 430,
                  padding: 24,
                }}
              >
                <div className="workspace-empty-icon">
                  <BookMarked size={27} />
                </div>

                <h2>Your Writing Studio</h2>

                <p>
                  A quiet space for your stories, poems, songs and
                  unfinished ideas.
                </p>

                <button
                  className="workspace-new-chat"
                  style={{
                    display: "inline-flex",
                    marginTop: 20,
                    width: "auto",
                    padding: "12px 20px",
                  }}
                  onClick={handleCreateDocument}
                  disabled={isCreatingDocument || isSwitchingDocument}
                >
                  <Plus size={17} />
                  {isCreatingDocument ? "Creating..." : "Create document"}
                </button>

                <p style={{ fontSize: 12, color: "#857780", marginTop: 18 }}>
                  {documentCountLabel}
                </p>
              </div>
            ) : (
              <div className="writing-studio-inner">
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                    flexWrap: "wrap",
                    marginBottom: 28,
                  }}
                >
                  <div>
                    <div
                      style={{
                        color: "#BD4C6C",
                        fontSize: 11,
                        fontWeight: 700,
                        letterSpacing: 1.5,
                        textTransform: "uppercase",
                        marginBottom: 7,
                      }}
                    >
                      WRITING STUDIO
                    </div>

                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: 8,
                        color: "#857780",
                        fontSize: 12,
                      }}
                    >
                      <Clock3 size={14} />
                      Last updated {formatDate(activeDocument.updated_at)}
                    </div>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: 7,
                      fontSize: 12,
                      color:
                        saveStatus === "error"
                          ? "#B33C50"
                          : saveStatus === "saved"
                            ? "#54836B"
                            : "#857780",
                    }}
                    role="status"
                    aria-live="polite"
                  >
                    {saveStatus === "saved" ? (
                      <Save size={15} />
                    ) : (
                      <Clock3 size={15} />
                    )}
                    {saveLabel}
                    {saveStatus === "error" && activeDocument && (
                      <button
                        type="button"
                        onClick={() =>
                          void saveDocumentDraft(activeDocument.id)
                        }
                        style={{
                          border: 0,
                          padding: 0,
                          color: "#99415F",
                          background: "transparent",
                          textDecoration: "underline",
                          cursor: "pointer",
                        }}
                      >
                        Retry
                      </button>
                    )}
                  </div>
                </div>

                {error && (
                  <p
                    role="alert"
                    style={{
                      color: "#B33C50",
                      fontSize: 13,
                      lineHeight: 1.5,
                      margin: "0 0 12px",
                    }}
                  >
                    {error}
                  </p>
                )}

                <input
                  value={documentTitle}
                  onChange={(event) => handleTitleChange(event.target.value)}
                  disabled={isSwitchingDocument}
                  placeholder="Untitled document"
                  aria-label="Document title"
                  style={{
                    width: "100%",
                    border: "none",
                    outline: "none",
                    background: "transparent",
                    color: "#40333E",
                    fontFamily: "inherit",
                    fontSize: "clamp(25px, 4vw, 36px)",
                    fontWeight: 700,
                    padding: "8px 0 18px",
                    borderBottom: "1px solid #EEDBD3",
                  }}
                />

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                    flexWrap: "wrap",
                    padding: "15px 0",
                    borderBottom: "1px solid #EEDBD3",
                  }}
                >
                  <label
                    style={{
                      fontSize: 12,
                      color: "#857780",
                      display: "flex",
                      alignItems: "center",
                      gap: 8,
                    }}
                  >
                    <FileText size={15} />
                    Document type

                    <select
                      value={activeDocument.document_type}
                      disabled={isSwitchingDocument}
                      onChange={(event) => {
                        const value = event.target.value as DocumentType;
                        const documentId = activeDocument.id;
                        setError("");

                        void updateDocument(documentId, {
                          document_type: value,
                        }).then((updated) => {
                          if (!mountedRef.current) return;
                          setDocuments((current) =>
                            current.map((item) =>
                              item.id === updated.id ? updated : item
                            )
                          );
                          if (activeDocumentIdRef.current === documentId) {
                            setActiveDocument(updated);
                          }
                        }).catch((updateError: unknown) => {
                          if (
                            !mountedRef.current ||
                            activeDocumentIdRef.current !== documentId
                          ) {
                            return;
                          }
                          setError(
                            updateError instanceof Error
                              ? `Could not update document type: ${updateError.message}`
                              : "Could not update document type."
                          );
                        });
                      }}
                      style={{
                        border: "1px solid #EEDBD3",
                        background: "#FFFCFA",
                        borderRadius: 8,
                        padding: "7px 10px",
                        color: "#40333E",
                      }}
                    >
                      {documentTypes.map((type) => (
                        <option key={type.value} value={type.value}>
                          {type.label}
                        </option>
                      ))}
                    </select>
                  </label>

                  <span
                    style={{
                      fontSize: 11,
                      color: "#A0929A",
                    }}
                  >
                    Your document is private to your account.
                  </span>
                </div>

                <div className="writing-toolbar" aria-label="Tools for selected text">
                  <span className="writing-toolbar-label">Selection tools</span>
                  <div className="tool-row">
                    {SELECTION_TOOLS.map((tool) => (
                      <button
                        type="button"
                        key={tool.label}
                        disabled={isSending || selection.start === selection.end}
                        onClick={() => void handleSelectionTool(tool.instruction)}
                      >
                        {tool.label}
                      </button>
                    ))}
                  </div>
                </div>
                {preview && preview.documentId === activeDocument?.id && (
                  <div className="selection-preview" aria-live="polite">
                    {preview.result || "Bibble is thinking..."}
                    {preview.done && (
                      <div className="tool-row">
                        <button type="button" onClick={applyPreview}>
                          Replace
                        </button>
                        <button type="button" onClick={() => setPreview(null)}>
                          Discard
                        </button>
                      </div>
                    )}
                  </div>
                )}

                <textarea
                  ref={documentEditorRef}
                  onSelect={(event) =>
                    setSelection({
                      start: event.currentTarget.selectionStart,
                      end: event.currentTarget.selectionEnd,
                    })
                  }
                  value={documentContent}
                  onChange={(event) =>
                    handleContentChange(event.target.value)
                  }
                  disabled={isSwitchingDocument}
                  placeholder="Every great piece of writing begins somewhere...

Start writing here. Don't worry about making it perfect. Let the ideas flow."
                  aria-label="Document content"
                  spellCheck
                  style={{
                    flex: 1,
                    width: "100%",
                    minHeight: 420,
                    resize: "vertical",
                    border: "none",
                    outline: "none",
                    background: "transparent",
                    color: "#40333E",
                    fontFamily:
                      "'Noto Serif Bengali', Georgia, serif",
                    fontSize: 16,
                    lineHeight: 1.95,
                    padding: "28px 2px",
                  }}
                />

                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 10,
                    flexWrap: "wrap",
                    paddingTop: 12,
                    borderTop: "1px solid #EEDBD3",
                    color: "#857780",
                    fontSize: 12,
                  }}
                >
                  <button
                    type="button"
                    className="word-goal-button"
                    title="Click to change word goal"
                    aria-label={`${wordCount} of ${wordGoal} words. Click to change word goal.`}
                    onClick={() =>
                      setWordGoal((current) => {
                        const idx = WORD_GOALS.indexOf(current);
                        return WORD_GOALS[(idx + 1) % WORD_GOALS.length];
                      })
                    }
                  >
                    <svg className="word-goal-ring" viewBox="0 0 20 20" aria-hidden="true">
                      <circle className="word-goal-track" cx="10" cy="10" r={ringRadius} />
                      <circle
                        className={`word-goal-fill ${goalProgress >= 1 ? "complete" : ""}`}
                        cx="10"
                        cy="10"
                        r={ringRadius}
                        strokeDasharray={ringCircumference}
                        strokeDashoffset={ringOffset}
                      />
                    </svg>
                    <span>
                      {wordCount} / {wordGoal} words
                    </span>
                  </button>

                  <span>Changes save automatically</span>
                </div>
              </div>
            )}
          </section>
        ) : (
          <div className="workspace-conversation">
            {project && (
              <div className="project-workspace-context">
                <div>
                  <span className="project-context-type">
                    {project.project_type}
                  </span>

                  <h2>{project.title}</h2>

                  {project.description && <p>{project.description}</p>}
                </div>

                <span className="project-detail-status">
                  {project.status || "Active"}
                </span>
              </div>
            )}

            <div className="workspace-conversation-heading">
              <div className="workspace-ai-avatar">
                <Sparkles size={21} />
              </div>

              <div>
                <h2>Bibble AI</h2>
                <p>
                  {project
                    ? `Your creative companion for ${project.title}`
                    : "Your creative companion"}
                </p>
              </div>

              <span className="workspace-model-status">
                <span />
                Ready to create
              </span>
            </div>

            

<div
  className="workspace-message-list"
  ref={messageListRef}
  onScroll={handleMessageScroll}
>
  {isLoadingMessages ? (
    <div className="workspace-msg-skeleton" aria-label="Loading conversation">
      <div className="bibble-skeleton workspace-msg-skeleton-bubble user" />
      <div className="bibble-skeleton workspace-msg-skeleton-bubble assistant-tall" />
      <div className="bibble-skeleton workspace-msg-skeleton-bubble user" />
      <div className="bibble-skeleton workspace-msg-skeleton-bubble" />
    </div>
  ) : shownMessages.length === 0 && !streamingText && !generationStatus ? (
    <div className="workspace-empty-state">
      <div className="workspace-empty-icon">
        <Sparkles size={27} />
      </div>

      <h2>
        {project
          ? "Let's bring this project to life."
          : "Every idea has a beginning."}
      </h2>

      <p>
        {project
          ? "Develop your ideas, explore new directions, and build your project one thought at a time."
          : "Share a thought, a feeling, or a half-written idea. Let's create something together."}
      </p>
      <div className="tool-row">
        {STARTERS.map((starter) => (
          <button type="button" key={starter} onClick={() => setPrompt(starter)}>
            {starter}
          </button>
        ))}
      </div>
    </div>
  ) : (
    <>
      {shownMessages.map((message) => (
        <div
          className={`workspace-message workspace-message-${message.role}`}
          key={message.id}
        >
          {message.role === "assistant" && (
            <div className="workspace-message-avatar">
              <Sparkles size={16} />
            </div>
          )}

          <div
            className={`workspace-message-content ${
              message.role === "assistant" ? "workspace-assistant-markdown" : ""
            }`}
          >
            {message.role === "assistant" && (
              <div className="workspace-message-author">
                Bibble AI
              </div>
            )}

            {message.role === "assistant" ? (
              <ReactMarkdown>{message.content}</ReactMarkdown>
            ) : (
              <p>{message.content}</p>
            )}
            {message.metadata?.stopped === true && (
              <span className="workspace-stopped-note">Stopped</span>
            )}
            {message.role === "assistant" && (
              <div className="tool-row">
                <button
                  type="button"
                  onClick={() =>
                    navigator.clipboard
                      .writeText(message.content)
                      .then(() => showToast("Copied to clipboard", "success"))
                      .catch(() => {
                        setError("Could not copy.");
                        showToast("Could not copy text", "error");
                      })
                  }
                >
                  Copy
                </button>
                {activeDocument && (
                  <button
                    type="button"
                    onClick={() => insertIntoDocument(message.content)}
                  >
                    Insert into document
                  </button>
                )}
                {message.id === messages[messages.length - 1]?.id && (
                  <button
                    type="button"
                    disabled={isSending}
                    onClick={() => {
                      const last = [...messages]
                        .reverse()
                        .find((m) => m.role === "user");
                      if (last) {
                        void handleSend(
                          last.content,
                          false,
                          undefined,
                          message
                        );
                      }
                    }}
                  >
                    Regenerate
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      ))}

      {generationStatus && (
        <div
          className="workspace-message workspace-message-assistant"
          role="status"
          aria-live="polite"
        >
          <div className="workspace-message-avatar">
            <Sparkles size={16} />
          </div>

          <div className="workspace-message-content">
            <div className="workspace-generation-indicator">
              <span className="workspace-generation-text">
                {generationStatus === "thinking"
                  ? "Bibble is thinking"
                  : "Bibble is creating"}
              </span>

              <span
                className="workspace-generation-dots"
                aria-hidden="true"
              >
                <span />
                <span />
                <span />
              </span>
            </div>
          </div>
        </div>
      )}

      {streamingText && (
        <div className="workspace-message workspace-message-assistant">
          <div className="workspace-message-avatar">
            <Sparkles size={16} />
          </div>

          <div className="workspace-message-content workspace-assistant-markdown">
            <div className="workspace-message-author">
              Bibble AI
            </div>

            <ReactMarkdown>{streamingText}</ReactMarkdown>
          </div>
        </div>
      )}
    </>
  )}
</div>



            <div className="workspace-mobile-tools">
              <button
                onClick={() => setShowTools((current) => !current)}
                aria-expanded={showTools}
              >
                <WandSparkles size={17} />
                Creative tools
                <ChevronDown size={15} />
              </button>

              {showTools && (
                <div className="workspace-mobile-tool-menu">
                  {tools.map((tool) => (
                    <button
                      key={tool.name}
                      onClick={() => handleToolClick(tool.name)}
                    >
                      {tool.name}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="workspace-composer-area">
              {showJump && (
                <button
                  type="button"
                  className="workspace-jump-latest"
                  onClick={scrollToLatest}
                >
                  <ArrowDown size={14} />
                  Latest
                </button>
              )}

              {error && (
                <div
                  role="alert"
                  style={{
                    marginBottom: 10,
                    padding: "10px 13px",
                    borderRadius: 10,
                    color: "#a83d5d",
                    background: "#f9e7e8",
                    fontSize: 12,
                  }}
                >
                  {error}
                </div>
              )}

              <div className="workspace-composer">
                <textarea
                  ref={composerRef}
                  aria-label="Message Bibble"
                  value={prompt}
                  onChange={(event) => {
                    setPrompt(event.target.value);
                    signalTyping();
                  }}
                  placeholder={
                    project
                      ? `Continue working on ${project.title}...`
                      : "Tell Bibble what's on your mind..."
                  }
                  rows={1}
                  disabled={
                    isSending || isLoadingMessages || isLoadingConversations
                  }
                  onKeyDown={(event) => {
                    if (
                      event.key === "Enter" &&
                      !event.shiftKey &&
                      !event.nativeEvent.isComposing
                    ) {
                      event.preventDefault();
                      handleSend();
                    }
                  }}
                />

                <div className="workspace-composer-footer">
                  <div className="workspace-composer-hint">
                    <Sparkles size={14} />
                    <span>
                      {isSending
                        ? "Bibble is replying. Press stop to cancel."
                        : "Enter to send · Shift + Enter for a new line"}
                    </span>
                  </div>

                  <button
                    className="workspace-send-button"
                    onClick={
                      isSending
                        ? () => abortRef.current?.abort()
                        : () => void handleSend()
                    }
                    disabled={
                      !isSending &&
                      (!prompt.trim() ||
                        isLoadingMessages ||
                        isLoadingConversations)
                    }
                    aria-label={isSending ? "Stop reply" : "Send message"}
                  >
                    {isSending ? (
                      <Square size={14} fill="currentColor" />
                    ) : (
                      <ArrowUp size={19} />
                    )}
                  </button>
                </div>
              </div>

              <p className="workspace-disclaimer">
                Your creativity comes first.
              </p>
            </div>
          </div>
        )}
      </main>

      <aside className="workspace-right-panel">
        <div className="workspace-right-heading">
          <h3>Creative tools</h3>

          <button
            type="button"
            onClick={() => setToolsCollapsed((current) => !current)}
            aria-label="Toggle creative tools"
            aria-expanded={!toolsCollapsed}
          >
            <ChevronDown
              size={18}
              style={{ rotate: toolsCollapsed ? "-90deg" : "0deg" }}
            />
          </button>
        </div>

        <div className="workspace-tool-list" hidden={toolsCollapsed}>
          {tools.map((tool) => {
            const Icon = tool.icon;

            return (
              <button
                className="workspace-tool"
                key={tool.name}
                onClick={() => handleToolClick(tool.name)}
              >
                <div className="workspace-tool-icon">
                  <Icon size={18} />
                </div>

                <div>
                  <strong>{tool.name}</strong>
                  <span>{tool.description}</span>
                </div>
              </button>
            );
          })}
        </div>

        <div className="workspace-panel-divider" />

        <div className="workspace-project-heading">
          <h3>
            {mode === "writing" ? "Document information" : "Project information"}
          </h3>
          <MoreHorizontal size={18} />
        </div>

        {mode === "writing" && activeDocument ? (
          <div className="workspace-project-details">
            <div className="workspace-project-icon">
              <FileText size={19} />
            </div>

            <strong>{documentTitle || "Untitled document"}</strong>

            <span className="project-context-type">
              {activeDocument.document_type}
            </span>

            <p>
              {documentContent.trim()
                ? `${documentContent.trim().split(/\s+/).length} words written`
                : "Your document is ready for your ideas."}
            </p>

            <div className="project-detail-status">
              {saveLabel}
            </div>
          </div>
        ) : project ? (
          <div className="workspace-project-details">
            <div className="workspace-project-icon">
              <BookOpen size={19} />
            </div>

            <strong>{project.title}</strong>

            <span className="project-context-type">
              {project.project_type}
            </span>

            <p>
              {project.description ||
                "No project description has been added yet."}
            </p>

            <div className="project-detail-status">
              Status: {project.status || "Active"}
            </div>
          </div>
        ) : (
          <div className="workspace-no-project">
            <div className="workspace-project-icon">
              <BookOpen size={19} />
            </div>

            <strong>No project selected</strong>

            <p>
              Start a creative project to see its details here.
            </p>
          </div>
        )}

        <div className="workspace-mascot-card">
          <BibbleMuse variant="workspace" mood={museMood} />
        </div>

        <div className="workspace-panel-divider" />

        <div className="workspace-panel-tip">
          <Sparkles size={17} />

          <strong>A little inspiration</strong>

          <p>
            Don't worry about getting every word right. The best ideas
            often begin as imperfect thoughts.
          </p>
        </div>
      </aside>

      <ConfirmDialog
        open={Boolean(pendingDeleteConversation)}
        title="Delete conversation?"
        description={
          pendingDeleteConversation
            ? `Delete "${pendingDeleteConversation.title}"? This conversation and its messages will be permanently deleted.`
            : ""
        }
        confirmLabel="Delete"
        busy={isManagingConversation}
        onConfirm={() => void confirmDeleteConversation()}
        onCancel={() => {
          if (!isManagingConversation) setPendingDeleteConversation(null);
        }}
      />

    </div>
  );
}
