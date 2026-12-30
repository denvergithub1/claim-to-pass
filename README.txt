Free sample and sign-in fix

Upload these two files to your site repository on GitHub, replacing the old ones:
  app.js
  index.html

What changes:
- The "Unlock the full patent bar course" box no longer pops up when the site opens. It shows only when a student
  without a plan tries something paid: a 21st question, a video after the first one, the final exams, and so on.
- A student who signs in without a plan now lands on the Home page, with the price, instead of inside the course.
  If they press Open on Patent bar prep they get the free sample (20 questions and the first video), with a bar
  at the top showing how many free questions are left and a button to subscribe.

backend.js, config.js and the tour video did not change. Nothing changes in Supabase.
