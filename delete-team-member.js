import { initializeApp } from 'firebase/app';
import { getFirestore, doc, deleteDoc, getDocs, collection } from 'firebase/firestore';
import { readFileSync } from 'fs';

const config = JSON.parse(readFileSync('./firebase-applet-config.json', 'utf8'));
const app = initializeApp(config);
const db = getFirestore(app, config.firestoreDatabaseId);

async function del() {
  const querySnapshot = await getDocs(collection(db, 'teamMembers'));
  querySnapshot.forEach(async (document) => {
    const data = document.data();
    if (data.name?.toLowerCase().includes('aniruddh') || data.name?.toLowerCase().includes('bhavitha')) {
       console.log("Deleting team member:", document.id);
       await deleteDoc(doc(db, 'teamMembers', document.id));
    }
  });
}
del().then(() => setTimeout(() => process.exit(0), 1000));
