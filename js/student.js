seedDemoData();
const user = requireAuth(["student"]);
if (!user) throw new Error("redirect");

showUnauthorizedBanner();

// Notify IIFE to re-render after application submission
function onApplicationSubmitted() {
  if (window.studentApp && typeof window.studentApp.showPage === 'function') {
    window.studentApp.showPage(window.studentApp.currentPage || 'overview');
  }
}

initApplicationWizard();
