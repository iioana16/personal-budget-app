# 💰 Personal Budget Management App

A **Personal Budget Management Application** built with **Angular + Ionic + Firebase**.  
The app is in **Romanian**, but this documentation is in English for a wider audience.

---

## 📋 Features
- **User Authentication:** Registration, login, password reset via Firebase  
- **Income & Expense Management:** Add, edit, delete transactions  
- **Financial Analysis:** Interactive charts with Chart.js + ng2-charts  
- **Data Storage:** Firebase Firestore  
- **Currency Management:** Choose preferred currency, currency converter via API  
- **Notes:** Monthly reminders  
- **Theme Support:** Dark/Light mode  
- **PDF Export:** Export expenses data using jsPDF  
- **Transaction Views:** Daily, monthly, yearly  

---

## 🛠️ Tech Stack
- **Frontend:** Angular, Ionic, TypeScript, HTML, SCSS/CSS  
- **Backend & Database:** Firebase (Authentication + Firestore)  
- **Libraries:** AngularFire, Chart.js, ng2-charts, jsPDF, Ionic components  
- **Tools:** Node.js, npm, Visual Studio Code  

---

## 🚀 Getting Started

### 1. Clone the repository
```bash
git clone https://github.com/iioana16/personal-budget-app.git
cd personal-budget-app
```

### 2. Install dependencies
```bash
npm install
```

### 3. Configure environments
Copy **``src/environments/environment.example.ts``** to:

- ``src/environments/environment.ts``

- ``src/environments/environment.prod.ts``

Then replace the placeholders with your Firebase and API keys.

### 4. Run the app
```bash
ionic serve
```
or with Angular CLI:
```bash
ng serve
```
Open http://localhost:4200 in your browser.
