import { handlePersonalPilot } from "../_shared/personalReminderPilot.ts";
Deno.serve(request => handlePersonalPilot(request, { env: name => Deno.env.get(name), fetch }));
