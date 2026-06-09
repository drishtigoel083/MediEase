/*
  Firestore Schema Documentation

  Collections:
  
  1. users
     - id: string (Auth UID)
     - name: string
     - phoneOrEmail: string
     - role: string ("patient" | "admin")
     - createdAt: timestamp
     
  2. doctors
     - id: string (auto-generated ID)
     - name: string
     - specialization: string
     - availableTimeRange: { start: string "10:00", end: string "13:00" }
     - isActive: boolean
     
  3. slots
     - id: string (auto-generated ID)
     - doctorId: string (reference to doctors)
     - date: string "YYYY-MM-DD"
     - time: string "10:15"
     - status: string ("available" | "booked" | "blocked")
     
  4. bookings
     - id: string (auto-generated ID)
     - patientId: string (reference to users - optional if instant guest)
     - patientName: string
     - doctorId: string (reference to doctors)
     - slotId: string (reference to slots)
     - date: string "YYYY-MM-DD"
     - time: string "10:15"
     - status: string ("confirmed" | "cancelled")
     - bookedAt: timestamp
*/
