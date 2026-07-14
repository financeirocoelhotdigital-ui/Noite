import React, { useState, useEffect } from "react";
import { X, Save, Trash2, PieChart } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { Budget, Category } from "../types";
import { formatCurrency } from "../lib/utils";
import { useCategorias } from "../context/CategoriasContext";

interface BudgetFormProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (budget: Partial<Budget>) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
  budget?: Budget | null;
  month: number;
  year: number;
}

export function BudgetForm({ isOpen, onClose, onSave, onDelete, budget, month, year }: BudgetFormProps) {
  const { categories } = useCategorias();
  const [categoryId, setCategoryId] = useState("");
  const [plannedValue, setPlannedValue] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (budget) {
      setCategoryId(budget.categoryId);
      setPlannedValue(budget.plannedValue.toString());
    } else {
      setCategoryId("");
      setPlannedValue("");
    }
  }, [budget, isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!categoryId || !plannedValue) return;

    setLoading(true);
    try {
      const category = categories.find(c => c.id === categoryId);
      await onSave({
        categoryId,
        categoryName: category?.name || "Sem Categoria",
        plannedValue: parseFloat(plannedValue),
        month,
        year
      });
      onClose();
    } catch (error) {
      console.error("Erro ao salvar orçamento:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!budget?.id || !onDelete) return;
    if (!window.confirm("Tem certeza que deseja excluir este orçamento?")) return;

    setLoading(true);
    try {
      await onDelete(budget.id);
      onClose();
    } catch (error) {
      console.error("Erro ao excluir orçamento:", error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="bg-white w-full max-w-md rounded-4xl overflow-hidden shadow-2xl"
          >
            <div className="bg-primary-dark p-6 text-white flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-primary-lime/20 flex items-center justify-center text-primary-lime">
                  <PieChart size={20} />
                </div>
                <div>
                  <h3 className="text-lg font-bold">{budget ? "Editar Orçamento" : "Novo Orçamento"}</h3>
                  <p className="text-xs text-white/50 font-medium uppercase tracking-widest">
                    {new Date(year, month).toLocaleDateString("pt-BR", { month: "long", year: "numeric" })}
                  </p>
                </div>
              </div>
              <button onClick={onClose} className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center hover:bg-white/20 transition-colors">
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2 px-1">Categoria</label>
                  <select
                    value={categoryId}
                    onChange={(e) => setCategoryId(e.target.value)}
                    disabled={!!budget}
                    className="w-full h-14 rounded-2xl bg-bg-light border-none px-4 font-bold text-primary-dark focus:ring-2 focus:ring-primary-lime transition-all disabled:opacity-50"
                    required
                  >
                    <option value="">Selecione uma categoria</option>
                    {categories
                      .filter(c => c.type === "expense")
                      .map(cat => (
                        <option key={cat.id} value={cat.id}>{cat.name}</option>
                      ))
                    }
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2 px-1">Valor Planejado</label>
                  <div className="relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-gray-400">R$</span>
                    <input
                      type="number"
                      step="0.01"
                      value={plannedValue}
                      onChange={(e) => setPlannedValue(e.target.value)}
                      placeholder="0,00"
                      className="w-full h-14 rounded-2xl bg-bg-light border-none pl-12 pr-4 font-bold text-primary-dark focus:ring-2 focus:ring-primary-lime transition-all"
                      required
                    />
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                {budget && onDelete && (
                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={loading}
                    className="flex-1 h-14 rounded-2xl bg-rose-50 text-rose-600 font-bold flex items-center justify-center gap-2 hover:bg-rose-100 transition-all active:scale-95 disabled:opacity-50"
                  >
                    <Trash2 size={18} />
                    <span>Excluir</span>
                  </button>
                )}
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-[2] h-14 rounded-2xl bg-primary-dark text-white font-bold flex items-center justify-center gap-2 hover:bg-primary-dark/90 transition-all active:scale-95 shadow-lg shadow-primary-dark/10 disabled:opacity-50"
                >
                  <Save size={18} />
                  <span>{loading ? "Salvando..." : "Salvar Orçamento"}</span>
                </button>
              </div>
            </form>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
