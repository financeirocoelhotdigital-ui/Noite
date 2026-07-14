import React from "react";
import { formatCurrency, cn } from "../lib/utils";
import { CloudUpload, FileText, Download, Trash2, Plus, Search, Filter, MoreVertical, Edit2 } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

import { collection, addDoc, deleteDoc, doc, updateDoc } from "firebase/firestore";
import { db, auth } from "../lib/firebase";
import { handleFirestoreError, OperationType } from "../lib/error-handler";

interface Document {
  id: string;
  name: string;
  date: string;
  type: string;
  size: string;
  userId: string;
}

interface DocumentsProps {
  documents: Document[];
}

const Documents: React.FC<DocumentsProps> = ({ documents }) => {
  const [isAdding, setIsAdding] = React.useState(false);
  const [editingDoc, setEditingDoc] = React.useState<Document | null>(null);
  const [searchTerm, setSearchTerm] = React.useState("");

  const filteredDocs = documents.filter(doc => 
    doc.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    doc.type.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleDelete = async (id: string) => {
    if (confirm("Deseja excluir este documento?")) {
      try {
        await deleteDoc(doc(db, "documents", id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `documents/${id}`);
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-primary-dark">Documentos e Comprovantes</h1>
          <p className="text-sm text-gray-500">Centralize seus arquivos financeiros</p>
        </div>
        <button 
          onClick={() => setIsAdding(true)}
          className="flex items-center gap-2 px-4 py-2 bg-primary-green text-primary-dark rounded-xl font-bold shadow-lg shadow-primary-green/20 hover:bg-primary-green/90 transition-all active:scale-95"
        >
          <CloudUpload size={18} />
          <span>Upload</span>
        </button>
      </div>

      <AnimatePresence>
        {isAdding && (
          <DocumentForm onClose={() => setIsAdding(false)} />
        )}
        {editingDoc && (
          <DocumentForm onClose={() => setEditingDoc(null)} initialData={editingDoc} />
        )}
      </AnimatePresence>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="md:col-span-2 space-y-6">
          <div className="bg-white rounded-4xl p-6 border border-gray-100 premium-shadow flex items-center gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
              <input 
                type="text" 
                placeholder="Buscar por nome ou categoria..." 
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-12 pr-4 py-3 bg-gray-50 border-none rounded-2xl text-sm focus:ring-2 focus:ring-primary-green transition-all"
              />
            </div>
            <button className="p-3 bg-gray-50 rounded-2xl text-gray-400 hover:text-primary-dark transition-colors">
              <Filter size={18} />
            </button>
          </div>

          <div className="space-y-4">
            <h3 className="text-lg font-bold text-primary-dark px-2">Seus Arquivos</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {filteredDocs.map((docItem) => (
                <motion.div 
                  key={docItem.id}
                  whileHover={{ y: -4 }}
                  className="bg-white p-5 rounded-3xl border border-gray-100 premium-shadow flex items-start justify-between group"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-primary-green/10 flex items-center justify-center text-primary-dark group-hover:bg-primary-dark group-hover:text-white transition-all">
                      <FileText size={20} />
                    </div>
                    <div>
                      <h4 className="font-bold text-primary-dark truncate max-w-[150px]">{docItem.name}</h4>
                      <p className="text-xs text-gray-500">{docItem.type} • {docItem.size}</p>
                      <p className="mt-1 text-[10px] font-bold text-gray-400 uppercase tracking-widest">{docItem.date}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button className="p-2 text-gray-400 hover:text-primary-dark transition-colors">
                      <Download size={18} />
                    </button>
                    <button 
                      onClick={() => setEditingDoc(docItem)}
                      className="p-2 text-gray-400 hover:text-primary-green transition-colors"
                    >
                      <Edit2 size={18} />
                    </button>
                    <button 
                      onClick={() => handleDelete(docItem.id)}
                      className="p-2 text-gray-400 hover:text-primary-red transition-colors"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </motion.div>
              ))}
              {filteredDocs.length === 0 && (
                <div className="col-span-full py-12 text-center bg-gray-50 rounded-3xl border-2 border-dashed border-gray-200">
                  <CloudUpload className="mx-auto text-gray-300 mb-4" size={48} />
                  <p className="text-gray-500 font-medium">Nenhum documento anexado ainda.</p>
                  <button className="mt-4 text-blue-600 font-bold hover:underline">Fazer primeiro upload</button>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-primary-dark rounded-4xl p-6 text-white">
            <h3 className="text-sm font-bold mb-4 flex items-center gap-2">
              <FileText size={16} className="text-primary-green" />
              Dica de Organização
            </h3>
            <p className="text-xs text-gray-300 leading-relaxed font-medium">
              Mantenha seus comprovantes de despesas dedutíveis (saúde, educação) organizados para facilitar sua declaração de Imposto de Renda.
            </p>
          </div>

          <div className="bg-white rounded-4xl p-6 border border-gray-100 premium-shadow">
            <h3 className="text-sm font-bold text-primary-dark mb-4">Categorias de Arquivos</h3>
            <div className="space-y-2">
              {[
                { label: "Recibos", count: 12, color: "bg-primary-dark" },
                { label: "Notas Fiscais", count: 8, color: "bg-primary-red" },
                { label: "Contratos", count: 3, color: "bg-orange-500" },
                { label: "Comprovantes", count: 25, color: "bg-primary-green" },
              ].map((cat, i) => (
                <div key={i} className="flex items-center justify-between p-3 rounded-xl hover:bg-gray-50 transition-colors cursor-pointer">
                  <div className="flex items-center gap-3">
                    <div className={cn("w-2 h-2 rounded-full", cat.color)}></div>
                    <span className="text-xs font-bold text-primary-dark">{cat.label}</span>
                  </div>
                  <span className="text-[10px] font-bold text-gray-400 bg-gray-100 px-2 py-0.5 rounded-full">{cat.count}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const DocumentForm: React.FC<{ onClose: () => void, initialData?: Document }> = ({ onClose, initialData }) => {
  const [name, setName] = React.useState(initialData?.name || "");
  const [type, setType] = React.useState(initialData?.type || "Recibo");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name) return;

    const uid = auth.currentUser?.uid;
    if (!uid) return;

    try {
      if (initialData) {
        await updateDoc(doc(db, "documents", initialData.id), {
          name,
          type,
          updatedAt: new Date().toISOString()
        });
      } else {
        await addDoc(collection(db, "documents"), {
          userId: uid,
          name,
          type,
          date: new Date().toLocaleDateString("pt-BR"),
          size: "0 KB", // Mock size as we don't have real storage
          createdAt: new Date().toISOString()
        });
      }
      onClose();
    } catch (error) {
      handleFirestoreError(error, initialData ? OperationType.UPDATE : OperationType.WRITE, initialData ? `documents/${initialData.id}` : "documents");
    }
  };

  return (
    <motion.div 
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
    >
      <motion.div 
        initial={{ scale: 0.9, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        className="bg-white rounded-[2.5rem] w-full max-w-md overflow-hidden shadow-2xl"
      >
        <div className="p-8">
          <h2 className="text-2xl font-black text-primary-dark mb-6">{initialData ? "Editar Documento" : "Novo Documento"}</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Nome do Arquivo</label>
              <input 
                type="text" 
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-5 py-4 bg-gray-50 border-none rounded-2xl text-sm focus:ring-2 focus:ring-primary-green transition-all"
                placeholder="Ex: Recibo Aluguel Março"
                required
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-2">Tipo</label>
              <select 
                value={type}
                onChange={(e) => setType(e.target.value)}
                className="w-full px-5 py-4 bg-gray-50 border-none rounded-2xl text-sm focus:ring-2 focus:ring-primary-green transition-all"
              >
                <option>Recibo</option>
                <option>Nota Fiscal</option>
                <option>Comprovante</option>
                <option>Contrato</option>
                <option>Outros</option>
              </select>
            </div>
            <div className="flex gap-3 pt-4">
              <button 
                type="button"
                onClick={onClose}
                className="flex-1 py-4 px-6 bg-gray-100 text-gray-500 rounded-2xl font-bold text-sm hover:bg-gray-200 transition-all"
              >
                Cancelar
              </button>
              <button 
                type="submit"
                className="flex-1 py-4 px-6 bg-primary-dark text-white rounded-2xl font-bold text-sm shadow-lg shadow-primary-dark/10 hover:bg-primary-dark/90 transition-all active:scale-95"
              >
                Salvar
              </button>
            </div>
          </form>
        </div>
      </motion.div>
    </motion.div>
  );
};

export default Documents;
