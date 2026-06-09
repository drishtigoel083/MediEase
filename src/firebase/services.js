import { initializeApp } from "firebase/app";
import { getFirestore, collection, addDoc, updateDoc, doc, getDocs, query, where, onSnapshot, setDoc } from "firebase/firestore";
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, GoogleAuthProvider, signInWithPopup, updateProfile } from "firebase/auth";

// Your Firebase configuration
// UPDATE THESE WITH YOUR REAL FIREBASE DETAILS
const firebaseConfig = {
    apiKey: "AIzaSyC5Pg0O_4Yyu25uTTtbaxq7dY5GKkCYAvE",
    authDomain: "mediease-33ae6.firebaseapp.com",
    projectId: "mediease-33ae6",
    storageBucket: "mediease-33ae6.firebasestorage.app",
    messagingSenderId: "495440533562",
    appId: "1:495440533562:web:9c8eb07c2dea8067533d03",
    measurementId: "G-0LRJCZN8Q1"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
export const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

// Auth Helpers
export const registerUser = async (email, password, name) => {
    try {
        const userCredential = await createUserWithEmailAndPassword(auth, email, password);
        await updateProfile(userCredential.user, { displayName: name });
        return { success: true, user: userCredential.user };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

export const loginUser = async (email, password) => {
    try {
        const userCredential = await signInWithEmailAndPassword(auth, email, password);
        return { success: true, user: userCredential.user };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

export const loginWithGoogle = async () => {
    try {
        const result = await signInWithPopup(auth, googleProvider);
        return { success: true, user: result.user };
    } catch (error) {
        return { success: false, error: error.message };
    }
};

export const logoutUser = async () => {
    await signOut(auth);
};

// Example to generate time slots dynamically based on a doctor's availability
export const generateTimeSlots = (startHour, endHour, intervalMinutes = 15) => {
    const slots = [];
    let currentHour = startHour;
    let currentMinute = 0;

    while (currentHour < endHour || (currentHour === endHour && currentMinute === 0)) {
        const formatTime = (h, m) => `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}`;
        slots.push(formatTime(currentHour, currentMinute));

        currentMinute += intervalMinutes;
        if (currentMinute >= 60) {
            currentHour += 1;
            currentMinute -= 60;
        }
    }
    return slots;
};

// Get Available Slots for a Given Doctor & Date
export const getAvailableSlots = async (doctorId, date, doctorStartHour, doctorEndHour) => {
    const allSlots = generateTimeSlots(doctorStartHour, doctorEndHour);

    // Query bookings to see what's already taken
    // In a real app, this query filters out booked slots
    try {
        const bookingsRef = collection(db, "bookings");
        const q = query(bookingsRef, where("doctorId", "==", doctorId), where("date", "==", date));
        const querySnapshot = await getDocs(q);

        const bookedSlotTimes = querySnapshot.docs.map(doc => doc.data().time);

        return allSlots.filter(t => !bookedSlotTimes.includes(t));
    } catch (error) {
        console.error("Error fetching slots:", error);
        // Fallback: return all slots for prototype view
        return allSlots;
    }
};

// Book an appointment
export const bookAppointment = async (bookingData) => {
    try {
        const docRef = await addDoc(collection(db, "bookings"), {
            ...bookingData,
            status: "confirmed",
            bookedAt: new Date().toISOString()
        });
        return { success: true, id: docRef.id };
    } catch (error) {
        console.error("Error booking appointment: ", error);
        return { success: false, error };
    }
};

// --- Patient Dashboard Helpers ---

export const getPatientBookings = async (patientId) => {
    try {
        const bookingsRef = collection(db, "bookings");
        const q = query(bookingsRef, where("patientId", "==", patientId));
        const querySnapshot = await getDocs(q);
        return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    } catch (error) {
        console.error("Error fetching patient bookings:", error);
        return [];
    }
};

export const getUserProfile = async (uid) => {
    try {
        const docRef = doc(db, "users", uid);
        const docSnap = await getDocs(query(collection(db, "users"), where("__name__", "==", uid)));
        if (!docSnap.empty) {
            return docSnap.docs[0].data();
        }
        return null;
    } catch (error) {
        return null;
    }
};

export const updateUserProfile = async (uid, data) => {
    try {
        const docRef = doc(db, "users", uid);
        await setDoc(docRef, data, { merge: true });
        return { success: true };
    } catch (error) {
        console.error("Error updating profile:", error);
        return { success: false, error };
    }
};
