import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";

import {
  collection,
  addDoc,
  getDocs,
  onSnapshot,
  query,
  orderBy
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

import {
  ref,
  uploadBytes,
  getDownloadURL
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-storage.js";


// SIGNUP
document.getElementById("signupForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();

  const name = document.getElementById("name").value;
  const file = document.getElementById("avatar").files[0];
  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  const userCred = await createUserWithEmailAndPassword(auth, email, password);

  const storageRef = ref(storage, "avatars/" + userCred.user.uid);
  await uploadBytes(storageRef, file);
  const photoURL = await getDownloadURL(storageRef);

  await addDoc(collection(db, "users"), {
    uid: userCred.user.uid,
    name,
    email,
    photoURL
  });

  window.location.href = "login.html";
});


// LOGIN
document.getElementById("loginForm")?.addEventListener("submit", async (e) => {
  e.preventDefault();

  const email = document.getElementById("email").value;
  const password = document.getElementById("password").value;

  await signInWithEmailAndPassword(auth, email, password);
  window.location.href = "dashboard.html";
});


// DASHBOARD
if (location.pathname.includes("dashboard.html")) {

  onAuthStateChanged(auth, async (user) => {
    if (!user) return location.href = "login.html";

    const snapshot = await getDocs(collection(db, "users"));
    const chatList = document.getElementById("chatList");

    snapshot.forEach(doc => {
      const u = doc.data();
      if (u.uid !== user.uid) {

        const div = document.createElement("div");
        div.className = "chat";

        div.innerHTML = `
          <img src="${u.photoURL}">
          <div class="chat-info">
            <h4>${u.name}</h4>
          </div>
        `;

        div.onclick = () => {
          localStorage.setItem("chatUser", JSON.stringify(u));
          location.href = "chat.html";
        };

        chatList.appendChild(div);
      }
    });
  });
}


// CHAT (REAL-TIME)
if (location.pathname.includes("chat.html")) {

  onAuthStateChanged(auth, async (user) => {

    const chatUser = JSON.parse(localStorage.getItem("chatUser"));
    document.getElementById("chatName").innerText = chatUser.name;

    const chatId = user.uid + "_" + chatUser.uid;

    const q = query(collection(db, "chats", chatId, "messages"), orderBy("time"));

    onSnapshot(q, (snapshot) => {
      const messagesDiv = document.getElementById("messages");
      messagesDiv.innerHTML = "";

      snapshot.forEach(doc => {
        const msg = doc.data();

        const div = document.createElement("div");
        div.className = "msg " + (msg.sender === user.uid ? "sent" : "received");
        div.innerText = msg.text;

        messagesDiv.appendChild(div);
      });
    });

    window.sendMessage = async () => {
      const text = document.getElementById("msg").value;

      await addDoc(collection(db, "chats", chatId, "messages"), {
        text,
        sender: user.uid,
        time: Date.now()
      });

      document.getElementById("msg").value = "";
    };
  });
}


// NAV
window.goBack = () => location.href = "dashboard.html";
window.logout = () => auth.signOut().then(() => location.href = "login.html");