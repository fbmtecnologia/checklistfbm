import { useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Card } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { CheckCircle2, Circle, Plus, Trash2, Edit2 } from "lucide-react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";

const CATEGORY_LABELS = {
  common: "Atualizações Comuns",
  intermediate: "Atualizações Intermediárias",
  important: "Atualizações Importantes",
};

const CATEGORY_COLORS = {
  common: "border-blue-200 bg-blue-50",
  intermediate: "border-amber-200 bg-amber-50",
  important: "border-red-200 bg-red-50",
};

const CATEGORY_ACCENT = {
  common: "text-blue-600",
  intermediate: "text-amber-600",
  important: "text-red-600",
};

export default function Home() {
  const { user, isAuthenticated } = useAuth();
  const [newDescription, setNewDescription] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<"common" | "intermediate" | "important">("common");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editDescription, setEditDescription] = useState("");

  // Fetch updates from database
  const { data: updates = [], isLoading, refetch } = trpc.updates.list.useQuery(undefined, {
    enabled: isAuthenticated,
  });

  // Mutations
  const createMutation = trpc.updates.create.useMutation({
    onSuccess: () => {
      refetch();
      setNewDescription("");
      toast.success("Atualização adicionada com sucesso!");
    },
    onError: (error) => {
      toast.error(error.message || "Erro ao adicionar atualização");
    },
  });

  const updateMutation = trpc.updates.update.useMutation({
    onSuccess: () => {
      refetch();
      setEditingId(null);
      setEditDescription("");
      toast.success("Atualização editada com sucesso!");
    },
    onError: (error) => {
      toast.error(error.message || "Erro ao editar atualização");
    },
  });

  const deleteMutation = trpc.updates.delete.useMutation({
    onSuccess: () => {
      refetch();
      toast.success("Atualização removida");
    },
    onError: (error) => {
      toast.error(error.message || "Erro ao remover atualização");
    },
  });

  const toggleCompleteMutation = trpc.updates.toggleComplete.useMutation({
    onSuccess: () => {
      refetch();
    },
    onError: (error) => {
      toast.error(error.message || "Erro ao atualizar status");
    },
  });

  const handleAddUpdate = async () => {
    if (!newDescription.trim()) {
      toast.error("Descrição não pode estar vazia");
      return;
    }

    await createMutation.mutateAsync({
      category: selectedCategory,
      description: newDescription,
    });
  };

  const handleToggleComplete = async (id: number) => {
    const update = updates.find((u) => u.id === id);
    if (update) {
      await toggleCompleteMutation.mutateAsync({
        id,
        completed: !update.completed,
      });
    }
  };

  const handleDeleteUpdate = async (id: number) => {
    await deleteMutation.mutateAsync({ id });
  };

  const handleEditUpdate = async (id: number, newDesc: string) => {
    if (!newDesc.trim()) {
      toast.error("Descrição não pode estar vazia");
      return;
    }

    await updateMutation.mutateAsync({
      id,
      description: newDesc,
    });
  };

  const groupedUpdates = {
    common: updates.filter((u) => u.category === "common").sort((a, b) => a.number - b.number),
    intermediate: updates.filter((u) => u.category === "intermediate").sort((a, b) => a.number - b.number),
    important: updates.filter((u) => u.category === "important").sort((a, b) => a.number - b.number),
  };

  const renderCategory = (category: "common" | "intermediate" | "important") => {
    const items = groupedUpdates[category];

    return (
      <div key={category} className="mb-16">
        <div className="mb-8">
          <h2 className={`text-3xl font-display ${CATEGORY_ACCENT[category]}`}>
            {CATEGORY_LABELS[category]}
          </h2>
          <div className={`h-1.5 w-20 mt-3 rounded-full ${CATEGORY_ACCENT[category].replace("text", "bg")}`}></div>
        </div>

        {items.length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <p className="text-base">Nenhuma atualização nesta categoria</p>
          </div>
        ) : (
          <div className="space-y-3">
            {items.map((update, index) => (
              <div
                key={update.id}
                className="animate-in fade-in slide-in-from-left-4 duration-300"
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <Card className={`p-5 border-l-4 transition-all duration-300 hover:shadow-lg hover:scale-[1.01] ${CATEGORY_COLORS[category]}`}>
                  <div className="flex items-start gap-4">
                    <button
                      onClick={() => handleToggleComplete(update.id)}
                      disabled={toggleCompleteMutation.isPending}
                      className="mt-0.5 flex-shrink-0 transition-all duration-300 hover:scale-125 active:scale-95 disabled:opacity-50"
                    >
                      {update.completed ? (
                        <CheckCircle2 className={`w-6 h-6 ${CATEGORY_ACCENT[category]}`} />
                      ) : (
                        <Circle className="w-6 h-6 text-gray-300" />
                      )}
                    </button>

                    <div className="flex-grow">
                      <div className="flex items-start gap-4 mb-2">
                        <span className={`text-2xl font-display ${CATEGORY_ACCENT[category]} flex-shrink-0 min-w-[2rem]`}>
                          {update.number}
                        </span>
                        <p
                          className={`text-base leading-relaxed transition-all duration-200 ${
                            update.completed
                              ? "line-through text-gray-400"
                              : "text-gray-800"
                          }`}
                        >
                          {update.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex gap-2 flex-shrink-0">
                      <Dialog>
                        <DialogTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setEditingId(String(update.id));
                          setEditDescription(update.description);
                        }}
                            className="h-8 w-8 p-0 hover:bg-gray-200/50 transition-colors duration-200"
                          >
                            <Edit2 className="w-4 h-4" />
                          </Button>
                        </DialogTrigger>
                        <DialogContent>
                          <DialogHeader>
                            <DialogTitle>Editar Atualização</DialogTitle>
                          </DialogHeader>
                          <div className="space-y-4">
                            <Textarea
                              value={editDescription}
                              onChange={(e) => setEditDescription(e.target.value)}
                              placeholder="Descrição da atualização"
                              className="min-h-24"
                            />
                            <div className="flex gap-2 justify-end">
                              <Button
                                variant="outline"
                                onClick={() => setEditingId(null)}
                              >
                                Cancelar
                              </Button>
                              <Button
                                onClick={() =>
                                  handleEditUpdate(update.id, editDescription)
                                }
                                disabled={updateMutation.isPending}
                              >
                                Salvar
                              </Button>
                            </div>
                          </div>
                        </DialogContent>
                      </Dialog>

                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteUpdate(update.id)}
                        disabled={deleteMutation.isPending}
                        className="h-8 w-8 p-0 text-red-500 hover:text-red-700 hover:bg-red-50/50 transition-all duration-200 disabled:opacity-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </Card>
              </div>
            ))}
          </div>
        )}
      </div>
    );
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-b from-white via-blue-50/30 to-white">
        <div className="text-center">
          <h1 className="text-4xl font-display text-gray-900 mb-4">Sistema de Atualizações</h1>
          <p className="text-gray-600 mb-6">Faça login para acessar seu checklist de atualizações</p>
          <Button onClick={() => window.location.href = "/api/oauth/callback"} className="bg-blue-600 hover:bg-blue-700">
            Fazer Login
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative overflow-hidden bg-gradient-to-b from-white via-blue-50/30 to-white">
      {/* Background Logo - Editorial Style */}
      <div className="fixed inset-0 pointer-events-none opacity-[0.15] left-0 top-1/4 z-0">
        <img
          src="/manus-storage/logo-workmed_03cc8800.png"
          alt="Logo Background"
          className="w-[700px] h-[700px] object-contain"
        />
      </div>

      {/* Main Content */}
      <div className="relative z-10 backdrop-blur-[0.5px]">
        {/* Header */}
        <header className="border-b border-gray-200 bg-white/98 backdrop-blur-md sticky top-0 z-20 shadow-sm">
          <div className="max-w-6xl mx-auto px-6 py-8 flex justify-between items-start">
            <div>
              <span className="inline-block text-xs font-accent tracking-widest text-blue-600 uppercase mb-2">Gerenciador de Atualizações</span>
              <h1 className="text-5xl font-display text-gray-900 mb-2">
                Sistema de Atualizações
              </h1>
              <p className="text-gray-600 text-lg">
                Organize e acompanhe todas as atualizações de seus sistemas de forma elegante e eficiente
              </p>
            </div>
            <Button
              variant="outline"
              onClick={() => {
                // Logout will be implemented via trpc.auth.logout
                window.location.href = "/api/logout";
              }}
              className="mt-2"
            >
              Sair
            </Button>
          </div>
        </header>

        {/* Main Container */}
        <main className="max-w-6xl mx-auto px-6 py-12">
          {/* Add New Update Section */}
          <Card className="mb-12 p-8 border-2 border-blue-200 bg-gradient-to-br from-blue-50/80 to-blue-100/40 shadow-lg">
            <h2 className="text-2xl font-display text-blue-900 mb-6">
              Adicionar Nova Atualização
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-accent text-gray-700 mb-3">
                  Categoria
                </label>
                <div className="flex gap-3">
                  {(["common", "intermediate", "important"] as const).map(
                    (cat) => (
                      <button
                        key={cat}
                        onClick={() => setSelectedCategory(cat)}
                        className={`px-4 py-2 rounded-lg font-medium transition-all duration-200 ${
                          selectedCategory === cat
                            ? `${CATEGORY_ACCENT[cat]} bg-white shadow-md`
                            : "text-gray-600 bg-white/50 hover:bg-white"
                        }`}
                      >
                        {CATEGORY_LABELS[cat].split(" ")[1]}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-accent text-gray-700 mb-3">
                  Descrição
                </label>
                <Textarea
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                  placeholder="Descreva a atualização que precisa ser feita..."
                  className="min-h-24 resize-none"
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && e.ctrlKey) {
                      handleAddUpdate();
                    }
                  }}
                />
              </div>

              <Button
                onClick={handleAddUpdate}
                disabled={createMutation.isPending || isLoading}
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 rounded-lg transition-all duration-200 flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <Plus className="w-5 h-5" />
                {createMutation.isPending ? "Adicionando..." : "Adicionar Atualização"}
              </Button>
            </div>
          </Card>

          {/* Updates by Category */}
          <div>
            {isLoading ? (
              <div className="text-center py-12">
                <p className="text-gray-600">Carregando atualizações...</p>
              </div>
            ) : (
              <>
                {renderCategory("common")}
                {renderCategory("intermediate")}
                {renderCategory("important")}

                {updates.length === 0 && (
                  <div className="text-center py-20">
                    <div className="text-7xl mb-6 opacity-50">📋</div>
                    <h3 className="text-3xl font-display text-gray-900 mb-3">
                      Nenhuma atualização ainda
                    </h3>
                    <p className="text-gray-600 text-lg max-w-md mx-auto">
                      Comece adicionando sua primeira atualização no formulário acima para organizar seus sistemas
                    </p>
                  </div>
                )}
              </>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
