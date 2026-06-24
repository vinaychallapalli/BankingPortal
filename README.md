# manit bank - Banking Portal Rest API

## API Documentation

- [Wiki](https://github.com/vinaychallapalli/BankingPortal/wiki)

## Technologies Used

- Spring Boot
- Spring Security
- MySQL
- Redis
- React (Frontend)

## Features

- User Registration & Login
- PIN Management (Create/Update)
- Cash Deposit & Withdrawal
- Fund Transfer
- Transaction History
- Email Notifications (Login alerts, OTP, Bank Statements)
- Role-based Access (Admin/User)

## Installation and Setup

1. Clone the repository: `git clone https://github.com/vinaychallapalli/BankingPortal.git`
2. Navigate to the project folder: `cd BankingPortal`
3. Configure MySQL: Set up a MySQL database, create a copy of `application.properties.sample`, rename it `application.properties`, and update the properties as needed.
4. Configure Redis: Ensure Redis is running on the configured host and port.
5. Build and run the project: `mvn spring-boot:run`

## Frontend

The React frontend is located in the `frontend/` directory.

```bash
cd frontend
npm install
npm run dev
```

## License

[MIT](LICENSE)
