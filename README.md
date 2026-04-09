# 🎟️ EventSphere – Hyper-Local Event Ticketing Platform

A **full-stack web application** for discovering, booking, and managing tickets for **nearby college fests, workshops, pop-ups, and community events**.

Users can explore events happening around them, book tickets instantly, and organizers can create and manage events from a dashboard.

---

# 🌐 Live Demo

🚀 **Live Website:**
👉 **[Click here to open the app](https://asset-manager--ompandey4906.replit.app/)**


---

# 📸 Screenshots

| Home Page      | Event Page     | Dashboard      |
| -------------- | -------------- | -------------- |
| Add Screenshot | Add Screenshot | Add Screenshot |

---

# 🚀 Features

### 👤 User Features

* User registration & login
* Browse nearby events
* Filter events by category, location, date
* View detailed event information
* Book tickets online
* QR code based ticket confirmation
* View booked tickets in dashboard
* Download ticket QR code

### 🧑‍💼 Organizer Features

* Create new events
* Upload event images
* Manage event details
* View ticket sales
* Track attendees

### 🛠️ Admin Features

* Approve or reject events
* Monitor users
* Platform analytics

---

# 🧠 Tech Stack

### Frontend

* React (Vite)
* Tailwind CSS
* React Router
* Axios

### Backend

* Node.js
* Express.js

### Database

* MongoDB
* Mongoose

### Authentication

* JWT Authentication
* Bcrypt Password Hashing

### Other Integrations

* Razorpay / Stripe (Payment)
* Nodemailer (Email confirmation)
* QR Code Generator
* Cloudinary (Image uploads)
* Google Maps / Mapbox (Location services)

---

# 🗂️ Project Structure

```
EventSphere
│
├── client
│   ├── components
│   ├── pages
│   ├── services
│   └── App.jsx
│
├── server
│   ├── controllers
│   ├── models
│   ├── routes
│   ├── middleware
│   └── config
│
└── README.md
```

---

# ⚙️ Installation & Setup

### 1️⃣ Clone the repository

```
git clone https://github.com/yourusername/eventsphere.git
cd eventsphere
```

---

### 2️⃣ Install dependencies

Frontend

```
cd client
npm install
```

Backend

```
cd ../server
npm install
```

---

### 3️⃣ Setup Environment Variables

Create a `.env` file in the **server folder**

Example:

```
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key

RAZORPAY_KEY=your_payment_key

CLOUDINARY_NAME=your_cloudinary_name
CLOUDINARY_KEY=your_cloudinary_key
CLOUDINARY_SECRET=your_cloudinary_secret

EMAIL_USER=your_email
EMAIL_PASS=your_email_password
```

---

### 4️⃣ Run the application

Start backend

```
cd server
npm run dev
```

Start frontend

```
cd client
npm run dev
```

---

# 📡 API Endpoints

### Authentication

```
POST /api/auth/register
POST /api/auth/login
```

### Events

```
GET /api/events
GET /api/events/:id
POST /api/events
PUT /api/events/:id
DELETE /api/events/:id
```

### Bookings

```
POST /api/bookings
GET /api/bookings/user
GET /api/bookings/event/:eventId
```

### Admin

```
GET /api/admin/events
PUT /api/admin/events/:id/approve
```

---

# 📦 Future Improvements

* AI event recommendation system
* Real-time ticket availability
* Mobile app version
* Event heatmap visualization
* Fraud ticket detection

---

# 🤝 Contributing

Contributions are welcome.

1. Fork the repo
2. Create your feature branch

```
git checkout -b feature/new-feature
```

3. Commit your changes

```
git commit -m "Added new feature"
```

4. Push to the branch

```
git push origin feature/new-feature
```

5. Open a Pull Request

---

# 📄 License

This project is licensed under the **MIT License**.

---

# 👨‍💻 Author

**Raja Ji**

GitHub:
https://github.com/YOUR_USERNAME

---

⭐ If you like this project, please **star the repository**.
