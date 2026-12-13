import { handleDeadlineReminders } from "../_shared/paymentDeadlines.ts";
Deno.serve(request => handleDeadlineReminders(request, { env: name => Deno.env.get(name), fetch }));
