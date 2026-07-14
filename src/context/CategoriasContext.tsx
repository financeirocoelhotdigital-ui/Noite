import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { Category, SubCategory, Tag } from "../types";
import { db, auth } from "../lib/firebase";
import { collection, onSnapshot, query, where, orderBy } from "firebase/firestore";
import { onAuthStateChanged } from "firebase/auth";
import { initializeDefaultCategories } from "../services/categoryService";

interface CategoriasContextType {
  categories: Category[];
  subCategories: SubCategory[];
  tags: Tag[];
  loading: boolean;
}

const CategoriasContext = createContext<CategoriasContextType | undefined>(undefined);

export function CategoriasProvider({ children }: { children: ReactNode }) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [subCategories, setSubCategories] = useState<SubCategory[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let unsubCat: (() => void) | null = null;
    let unsubSub: (() => void) | null = null;
    let unsubTags: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, (user) => {
      if (unsubCat) unsubCat();
      if (unsubSub) unsubSub();
      if (unsubTags) unsubTags();

      if (user) {
        setLoading(true);

        const handleCatSnapshot = (snap: any) => {
          if (snap.empty) {
            initializeDefaultCategories(user.uid);
          } else {
            const list = snap.docs.map((doc: any) => ({ id: doc.id, ...doc.data() } as Category));
            list.sort((a: Category, b: Category) => (a.name || "").localeCompare(b.name || ""));
            setCategories(list);
            setLoading(false);
          }
        };

        const setupCatListener = () => {
          try {
            unsubCat = onSnapshot(
              query(collection(db, "categories"), where("userId", "==", user.uid), orderBy("name", "asc")),
              handleCatSnapshot,
              (error) => {
                console.warn("Falling back to category query without orderBy:", error);
                unsubCat = onSnapshot(
                  query(collection(db, "categories"), where("userId", "==", user.uid)),
                  handleCatSnapshot,
                  (err) => {
                    console.error("Failed to load categories even without orderBy:", err);
                    setLoading(false);
                  }
                );
              }
            );
          } catch (e) {
            console.error("Error setting up categories listener:", e);
            setLoading(false);
          }
        };

        setupCatListener();

        const handleSubSnapshot = (snap: any) => {
          const list = snap.docs.map((doc: any) => ({ id: doc.id, ...doc.data() } as SubCategory));
          list.sort((a: SubCategory, b: SubCategory) => (a.name || "").localeCompare(b.name || ""));
          setSubCategories(list);
        };

        const setupSubListener = () => {
          try {
            unsubSub = onSnapshot(
              query(collection(db, "subCategories"), where("userId", "==", user.uid), orderBy("name", "asc")),
              handleSubSnapshot,
              (error) => {
                console.warn("Falling back to subCategories query without orderBy:", error);
                unsubSub = onSnapshot(
                  query(collection(db, "subCategories"), where("userId", "==", user.uid)),
                  handleSubSnapshot,
                  (err) => console.error("Failed to load subcategories:", err)
                );
              }
            );
          } catch (e) {
            console.error("Error setting up subcategories listener:", e);
          }
        };

        setupSubListener();

        const handleTagsSnapshot = (snap: any) => {
          const list = snap.docs.map((doc: any) => ({ id: doc.id, ...doc.data() } as Tag));
          list.sort((a: Tag, b: Tag) => (a.name || "").localeCompare(b.name || ""));
          setTags(list);
        };

        const setupTagsListener = () => {
          try {
            unsubTags = onSnapshot(
              query(collection(db, "tags"), where("userId", "==", user.uid), orderBy("name", "asc")),
              handleTagsSnapshot,
              (error) => {
                console.warn("Falling back to tags query without orderBy:", error);
                unsubTags = onSnapshot(
                  query(collection(db, "tags"), where("userId", "==", user.uid)),
                  handleTagsSnapshot,
                  (err) => console.error("Failed to load tags:", err)
                );
              }
            );
          } catch (e) {
            console.error("Error setting up tags listener:", e);
          }
        };

        setupTagsListener();
      } else {
        setCategories([]);
        setSubCategories([]);
        setTags([]);
        setLoading(false);
        unsubCat = null;
        unsubSub = null;
        unsubTags = null;
      }
    });

    return () => {
      unsubscribeAuth();
      if (unsubCat) unsubCat();
      if (unsubSub) unsubSub();
      if (unsubTags) unsubTags();
    };
  }, []);

  return (
    <CategoriasContext.Provider value={{ categories, subCategories, tags, loading }}>
      {children}
    </CategoriasContext.Provider>
  );
}

export function useCategorias() {
  const context = useContext(CategoriasContext);
  if (context === undefined) {
    throw new Error("useCategorias must be used within a CategoriasProvider");
  }
  return context;
}
