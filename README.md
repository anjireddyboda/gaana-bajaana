🎶 Gaana Bajaana

Bringing people together through music.

Gaana Bajaana is a Telugu offline music community built to bring people together through singing, music, friendship and shared experiences.

Beyond organising music meetups, Gaana Bajaana has developed a digital event-management system to simplify event registrations, attendee communication, QR-based entry passes and attendance tracking.

🌐 Website: https://gaanabajaana.vercel.app/
📸 Instagram: https://www.instagram.com/gaanabajaana._/

---

🌱 About the Project

Gaana Bajaana started with a simple idea: create a welcoming space where people can come together, sing their favourite songs and connect through music.

As the community grew, managing registrations, attendee information and event check-ins became increasingly important.

To address these challenges, I developed a digital system that automates several event-management activities and reduces manual operational work.

The platform has supported approximately seven offline music community editions.

---

✨ Key Features

1. Event Management

- Event information and announcements.
- Event details and community updates.
- Online registration workflow.

2. Automated Registration

- Attendee registration through Google Forms.
- Registration data management using Google Sheets.
- Automated workflows using Google Apps Script.

3. QR-Based Entry Passes

- Unique QR-based attendee entry passes.
- Automated email confirmations.
- QR-based attendee identification during check-in.

4. Digital Attendance Tracking

- QR code scanning through the check-in interface.
- Firebase-based attendance tracking.
- Digital check-in management.

5. Administrative Interface

- Dedicated admin interface.
- Event check-in management.
- Attendance-related operations.

---

🏗️ System Architecture

The project combines frontend web technologies with Google services and Firebase to create an integrated event-management workflow.

Registration Workflow

1. Attendees access the registration process.
2. Registration information is collected through Google Forms.
3. Responses are stored in Google Sheets.
4. Google Apps Script automates registration-related operations.
5. Unique QR-based entry passes are generated.
6. Confirmation emails are sent to registered attendees.

Check-in Workflow

1. Attendees present their QR entry passes at the event.
2. The check-in interface scans the QR code.
3. Attendee information is used for identification.
4. Firebase supports digital attendance tracking.
5. The admin interface supports event check-in operations.
Robo Check-In System

The Robo Check-In system is a mobile-friendly QR-based attendee verification and attendance management interface.

Core functionality:

- Camera-based QR code scanning using the jsQR JavaScript library.
- Attendee registration lookup through Google Cloud Firestore REST API.
- Duplicate check-in detection.
- Digital attendance status and timestamp updates.
- Attendance counter management.
- Google Apps Script integration for registration-sheet updates.
- Browser-based voice announcements using Web Speech API.
- Mobile camera flashlight support.
- Screen wake-lock functionality during check-in operations.

The system was designed to support faster attendee verification and smoother entry management during offline music community events.

---

🛠️ Technologies Used

Technology| Purpose
HTML| Web page structure
CSS| User interface styling
JavaScript| Frontend functionality
Google Forms| Registration collection
Google Sheets| Registration data management
Google Apps Script| Workflow automation
Firebase| Attendance tracking
Vercel| Website deployment
GitHub| Source code and version control

---

📂 Project Structure

The repository contains different interfaces and pages used by the platform.

File| Purpose
"index.html"| Main website
"register.html"| Registration interface
"checkin.html"| QR-based check-in
"admin.html"| Administrative interface
"contact.html"| Contact information
"gallery.html"| Community gallery

---

📈 Real-World Impact

Gaana Bajaana is not just a website or a development experiment. It is a technology-enabled community initiative.

- Supported approximately seven offline music community editions.
- Built a digital registration and attendee-management workflow.
- Introduced QR-based entry passes and digital check-ins.
- Used automation to reduce repetitive event-management activities.
- Improved the system through practical event operations and iterations.

---

🤖 AI-Assisted Development

This project was developed using AI-assisted software development tools, including:

- ChatGPT
- Claude

AI tools supported the development process, including brainstorming, implementation, debugging and iterative improvements.

The project involved translating real-world operational requirements into working software and continuously improving the system through practical use.

---

👨‍💻 Project Maintainer

Boda Anji Reddy

Project Founder and Developer – Gaana Bajaana Digital Platform

GitHub: https://github.com/anjireddyboda

---

📜 License

This project is licensed under the MIT License.

See the "LICENSE" file for details.

---

❤️ Our Vision

To make music more accessible, bring people closer through shared experiences and build a community where everyone feels welcome to participate.

Built with technology, powered by music, and driven by community. 🎶

---

## Security upgrade (staged)

See [DEPLOYMENT.md](DEPLOYMENT.md) for the mandatory Firebase migration, role configuration, staging checks, and rollout steps. See [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for an asset-rights inventory. Run the offline smoke suite with `node --test tests/security-smoke.test.cjs`.

The checker blocks offline and failed attendance writes, requires verified staff identity, and commits each attendance record and edition counter atomically. The public UI uses a current-event configuration with optional waitlist routing. Real-time Google Sheets synchronization needs a trusted replacement for the legacy Apps Script.
