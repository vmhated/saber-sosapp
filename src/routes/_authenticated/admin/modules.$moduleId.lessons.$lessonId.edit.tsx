import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useModules, useLessons } from "@/hooks/use-platform";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { 
  ArrowLeft, Save, Eye, Video, FileText, Layout, 
  Settings, CheckCircle2, AlertCircle, Plus, Trash2, 
  Image as ImageIcon, ListChecks, HelpCircle, ExternalLink,
  ChevronRight, Pencil, Loader2, Play
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  fetchLessonSituations, 
  fetchLessonActivities, 
  fetchContentReferences, 
  qk 
} from "@/lib/queries";
import { updateLesson, getYoutubeMetadata } from "@/lib/cms.functions";
import { Markdown } from "@/components/Markdown";

export const Route = createFileRoute("/_authenticated/admin/modules/$moduleId/edit")({
  component: () => <div className="p-20 text-center font-bold">Por favor, acesse a aula através da lista de aulas no editor de módulo.</div>,
});
