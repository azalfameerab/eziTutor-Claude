# Run and test each step

Start everything as shown in the [README](../README.md). "Codes" are the 6-digit SMS codes printed in the API terminal.

To run one test file:

```bash
pnpm --filter @ezitutor/api test:e2e test/auth.test.ts
```

## 1. Setup

- http://localhost:4000/health answers `{"ok":true}`.
- http://localhost:3000 shows sample tutors.
- `pnpm test` passes.

## 2. Accounts (`auth.test.ts`)

1. Open `/register`, join as a parent, and enter the code.
2. Log out. Log in with the password, then with **SMS code**.
3. Try `/forgot-password`.
4. Send a wrong password about 10 times in a minute. The site asks you to wait.

## 3. Tutor profiles (`tutors.test.ts`)

1. Join as a tutor and confirm the number. The overview shows what is missing.
2. Fill in each part of **Edit profile**. A phone number in the introduction is refused.
3. Add an ID and a degree in **Documents**.
4. When all required items are done, press **Send for approval**.

## 4. Admin approval (`tutors.test.ts`)

1. Log in as `admin@example.com` and open **Tutors**.
2. Open a waiting tutor, open the documents, and approve them.
3. **Approve and publish**, then **Give Verified badge**. The badge is refused until the documents are approved.
4. As the tutor, change the name. The old name stays public until the admin approves the new one.

## 5. Search (`tutors.test.ts`)

1. Filter `/tutors` by subject, class, city, area, place, fee, experience and gender.
2. Waiting or hidden profiles never appear.
3. In the API documentation, call `GET /api/v1/tutors/{slug}`. There is no phone, email, address or CNIC.

## 6. Contact requests (`requests.test.ts`)

1. As `parent1`, contact a tutor. As that tutor, open **Requests**: the parent's contact details are hidden.
2. As the parent, press **Show my details** on the request. The tutor now sees them. Hide them again and they disappear.
3. As the tutor, accept. Only now does the parent see the tutor's phone number.
4. Try the general setting in **Account**. A choice made on one request wins over it.
