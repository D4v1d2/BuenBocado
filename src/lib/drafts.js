const DATABASE = "buenbocado-local";
const STORE = "drafts";
export const DRAFT_ID = "recommendation";

function openDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE, 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore(STORE, { keyPath: "id" });
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    request.onblocked = () =>
      reject(
        new Error("Cierra otras pestañas de BuenBocado e inténtalo de nuevo."),
      );
  });
}

async function transact(mode, operation) {
  const database = await openDatabase();
  return new Promise((resolve, reject) => {
    const transaction = database.transaction(STORE, mode);
    const request = operation(transaction.objectStore(STORE));
    transaction.oncomplete = () => {
      database.close();
      resolve(request.result);
    };
    transaction.onabort = () => {
      database.close();
      reject(transaction.error || new Error("No se pudo guardar el borrador."));
    };
    transaction.onerror = () => {
      database.close();
      reject(transaction.error);
    };
  });
}

export function readDraft() {
  return transact("readonly", (store) => store.get(DRAFT_ID));
}
export function saveDraft(draft) {
  return transact("readwrite", (store) =>
    store.put({ ...draft, id: DRAFT_ID, savedAt: new Date().toISOString() }),
  );
}
export function clearDraft() {
  return transact("readwrite", (store) => store.delete(DRAFT_ID));
}
