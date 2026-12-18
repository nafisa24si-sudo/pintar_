# PINTAR physical QA checklist

Run against a staging environment only. Do not use production data.

| Scenario | Expected result | Result |
| --- | --- | --- |
| Scan QR from laptop camera | Correct participant is resolved; invalid code is rejected | Pending |
| Scan QR from smartphone camera | Same server validation and duplicate protection | Pending |
| Scan printed ID Card | Static QR remains readable and resolves correctly | Pending |
| GPS inside radius | Server recomputed distance allows scan during schedule | Pending |
| GPS outside radius | Server rejects with outside-radius response | Pending |
| Location permission denied | Browser shows clear recovery instruction; no scan request succeeds | Pending |
| Check-in then check-out | Server time, schedule, status, and work duration are correct | Pending |
| Double click/retry | One record per participant/date/stage | Pending |
| Download and print ID Card | Layout and QR remain readable | Pending |
| Admin authenticator login | Password alone is insufficient when MFA is enabled | Pending |
| Recovery code | Valid code works once; reuse is rejected | Pending |
| Network interruption | Clear error; retry does not duplicate data | Pending |

Browser geolocation and QR mocks are not substitutes for this checklist.
