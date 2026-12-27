// GoShip AI — l'assistant de l'équipe (Phase 1 : noyau, sans fournisseur d'IA).
// Toute la logique est dans ../_shared (testée par node --test) ; ce fichier ne
// fait que la brancher sur Deno. Contexte fixé ici : « equipe ». La base exige
// une permission de l'équipe et, si elle est obligatoire, la double authentification.
import { creerGestionnaire } from "../_shared/serveur.mjs";

const env = (nom: string) => Deno.env.get(nom) ?? "";
Deno.serve(creerGestionnaire({ contexte: "equipe", env }));
