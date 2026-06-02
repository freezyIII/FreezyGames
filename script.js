// Page-specific code for index.html
const contactForm = document.getElementById('contactForm');

document.addEventListener('DOMContentLoaded', () => {
    initContactForm();
});

function initContactForm() {
    if (contactForm) {
        contactForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const btn = contactForm.querySelector('button[type="submit"]');
            btn.textContent = 'Message envoyé!';
            setTimeout(() => {
                btn.textContent = 'Envoyer';
                contactForm.reset();
            }, 2000);
        });
    }
}
