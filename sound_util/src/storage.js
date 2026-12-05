export function openTakes() {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open('bee-letters-recording-studio', 1);
        request.onupgradeneeded = () => request.result.createObjectStore('takes');
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
    });
}

export function readTakes(database) {
    return new Promise((resolve, reject) => {
        const takes = new Map();
        const transaction = database.transaction('takes');
        const request = transaction.objectStore('takes').openCursor();
        request.onsuccess = () => {
            const cursor = request.result;
            if (!cursor) return;
            takes.set(cursor.key, cursor.value);
            cursor.continue();
        };
        transaction.oncomplete = () => resolve(takes);
        transaction.onabort = () => reject(transaction.error);
    });
}

export function saveTake(database, path, blob) {
    return new Promise((resolve, reject) => {
        const transaction = database.transaction('takes', 'readwrite');
        transaction.objectStore('takes').put(blob, path);
        transaction.oncomplete = () => resolve();
        transaction.onabort = () => reject(transaction.error);
    });
}
