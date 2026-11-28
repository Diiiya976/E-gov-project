# Ward 06 Civic Council - Website with Staff Dashboard

Node.js + Express + MongoDB. Everything (notices, PDFs, events, participants, staff login sessions) is stored in MongoDB. No Cloudinary.

## 1. What you need

- Node.js 18 or newer
- MongoDB running on your computer (MongoDB Community Server), **or** a free MongoDB Atlas cluster

## 2. Start the website

```
npm install
npm start
```

Then open http://localhost:3000

(If MongoDB is not on your computer, put your Atlas link in `MONGODB_URI` inside the `.env` file first.)

## 3. Staff login

Open http://localhost:3000/login.html

- Email: `staff@example.com`
- Password: `ward6Staff`

The account is created automatically the first time the server starts (the password is saved hashed).
To change the login, edit `STAFF_EMAIL` / `STAFF_PASSWORD` in `.env` and restart the server.

## 4. The QR code

1. In the dashboard open **Create Event** and fill the form (the fee you type is the amount customers see).
2. The QR code pops up right after you create the event. You can open it again any time with the **QR code** button, then download and print it.
3. A customer scans it, sees the event and the amount, fills in their details and presses **Proceed**. They are saved in the database and appear in the **Participants** tab and the **Overview** counts.

**Important:** the QR code contains the address in `BASE_URL` (in `.env`).
`http://localhost:3000` only works on your own computer. To test with a phone:

1. Connect the phone and the computer to the same wifi.
2. Find the computer's wifi address (for example `192.168.1.5`).
3. Set `BASE_URL=http://192.168.1.5:3000` in `.env` and restart.
4. Make a new QR code (old ones keep the old address).

When the site is online, set `BASE_URL` to the real website address.

## 5. How payment works (please read)

The amount always comes from the database, so customers cannot change it.
After pressing Proceed the person is saved with payment status **pending**. Staff confirm the money in the **Participants** tab with **Mark as paid**.
In-office registrations can be saved as **paid in cash** straight away.

This project does **not** collect money online. To take real payments, connect a payment service (for example eSewa or Khalti) in the register route in `routes/public.js` and only mark the person as paid after the service confirms the payment.

## 6. Directory brief

```
ward06-backend/                  <- open the terminal here
|
|-- package.json                 project name + list of packages (npm install reads this)
|-- package-lock.json            exact package versions (made by npm, do not edit)
|-- .env                         secret settings: database link, staff login, QR address (hidden file)
|-- .gitignore                   files git must not upload (.env, node_modules)
|-- README.md                    this guide
|
|-- server.js                    START HERE: connects to MongoDB, sets up login sessions,
|                                creates the staff account, serves the website
|-- utils.js                     helpers: today's date, event status (Open/Closed/Scheduled),
|                                text checking, error maker
|-- enroll.js                    checks a person's details and saves them as a participant
|                                (used by the QR page and by in-office registration)
|
|-- models/                      what is stored in MongoDB (one file per collection)
|   |-- User.js                  staff account (email + hashed password)
|   |-- Notice.js                notices, including the attached PDF
|   |-- Event.js                 events: title, description, time, fee, publish date, deadline
|   `-- Participant.js           people registered for an event, with payment status
|
|-- middleware/
|   `-- auth.js                  blocks dashboard actions when nobody is logged in
|
|-- routes/                      the server addresses (API) the website talks to
|   |-- auth.js                  /api/login, /api/logout, /api/me
|   |-- public.js                no login needed: notices, open events, PDF download, registration
|   `-- admin.js                 staff only: publish/delete notices, create/delete events,
|                                QR codes, participants list, in-office registration, mark as paid
|
`-- public/                      the website itself (what the browser loads)
    |-- index.html               home page (notices + open events)
    |-- pay.html                 page opened by the QR code: shows the amount + registration form
    |-- login.html               staff login page
    |-- dashboard.html           staff dashboard (5 tabs)
    |-- style.css                one stylesheet for all four pages
    |-- api.js                   shared helpers: api() for talking to the server, dates, clean()
    |-- script.js                home page behaviour
    |-- pay.js                   QR page behaviour (loads the event, sends the registration)
    |-- login.js                 login form behaviour
    `-- dashboard.js             dashboard behaviour (tabs, forms, tables, QR popup)
```

| If you want to change... | Edit this file |
|---|---|
| Page text, headings, footer | `public/index.html` |
| Colours, spacing, fonts | `public/style.css` |
| Currency symbol (Rs. / $) | `currency` at the top of `public/api.js` |
| Staff email / password | `STAFF_EMAIL`, `STAFF_PASSWORD` in `.env`, then restart |
| Address inside the QR codes | `BASE_URL` in `.env`, then restart |
| Database | `MONGODB_URI` in `.env` |
| Event or notice rules (max lengths, date checks) | `routes/admin.js` |
| Registration rules (phone, email checks) | `enroll.js` |
| What is saved for a notice, event or person | the file in `models/` |

## 7. Before putting it online

- Change `SESSION_SECRET` and the staff password in `.env`.
- Set `NODE_ENV=production` and serve the site over HTTPS (login cookies are then marked secure).
- Do not upload the `.env` file to GitHub (it is already in `.gitignore`).
- PDFs are limited to 5MB because they are stored inside MongoDB.
