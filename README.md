# 💙 Romantic Website - Setup Guide

## Formspree Setup (5 min, free)

Form responses sourav0052@gmail.com pe aayenge, bas yeh steps follow karo:

1. **https://formspree.io** pe jao
2. "Get Started Free" pe click karo
3. **sourav0052@gmail.com** se sign up karo
4. Dashboard mein "New Form" banao, naam rakh do "My Love Form" kuch bhi
5. Tumhe milega ek Form ID jaise: `xpzgkwqr`
6. **index.html** mein yeh line dhundo:
   ```
   action="https://formspree.io/f/YOUR_FORM_ID"
   ```
   Aur `YOUR_FORM_ID` ki jagah apna ID daalo, jaise:
   ```
   action="https://formspree.io/f/xpzgkwqr"
   ```

## Website ko online kaise karo (Free)

### Option 1: Netlify Drop (Sabse Aasaan - 2 min)
1. https://app.netlify.com/drop pe jao
2. Poora `mittimoneycode` folder drag & drop karo
3. Done! Link milega jaise: `https://graceful-fox-123.netlify.app`
4. Woh link GF ko bhejo 💙

### Option 2: GitHub Pages
1. GitHub pe repo banao
2. Settings > Pages > Deploy from main
3. Link milega: `https://username.github.io/repo-name`

## Photos Add Karna
- `index.html` mein Page 2 pe `photo-placeholder` div ke andar apni GF ki photo add karo
- Ya photo ko `photo.jpg` naam se folder mein rakh do aur CSS mein update karo

## Files
- `index.html` — Main website
- `style.css` — Design (blue theme)
- `script.js` — Animations & form logic
