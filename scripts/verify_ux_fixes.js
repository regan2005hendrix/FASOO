const fs = require('fs');

const pageContent = fs.readFileSync('src/app/page.tsx', 'utf8');
const cartContent = fs.readFileSync('src/app/cart/page.tsx', 'utf8');
const profileContent = fs.readFileSync('src/app/profile/page.tsx', 'utf8');

const tests = [
  {
    name: 'Add-to-cart toast removed from handleAddToCart',
    pass: !pageContent.includes('showToast(`Added') && !pageContent.includes('Added 2x')
  },
  {
    name: 'Mobile nav You are Home toast removed',
    pass: !pageContent.includes('showToast("You are Home")')
  },
  {
    name: 'Mobile nav Search dishes toast removed',
    pass: !pageContent.includes('showToast("Search dishes & restaurants")')
  },
  {
    name: 'Global toast positioned at top-6 avoiding cart overlap',
    pass: pageContent.includes('fixed top-6 left-1/2')
  },
  {
    name: 'Account Panel has avatar and camera edit button',
    pass: pageContent.includes('IconCamera') && pageContent.includes('Edit Pic') && pageContent.includes('isAvatarModalOpen')
  },
  {
    name: 'Dining voucher modal has Copy Code button & feedback in cart page',
    pass: cartContent.includes('handleCopyVoucher') && cartContent.includes('Copy Code') && cartContent.includes('Copied! ✓')
  },
  {
    name: 'Profile page has no avatar edit section in Tab 3',
    pass: profileContent.includes('Account Details') && !profileContent.includes('Change Profile Picture') && !profileContent.includes('isAvatarModalOpen')
  },
  {
    name: 'Avatar upload displays "Uploading image..." and removes "optimizing picture"',
    pass: pageContent.includes('Uploading image...') && !pageContent.includes('optimizing picture')
  },
  {
    name: 'Live dispatch progress timeline has uncollapsed layout with proper icon gap',
    pass: profileContent.includes('Live Dispatch Progress') &&
          profileContent.includes('flex items-start gap-3.5 relative') &&
          profileContent.includes('w-8 h-8 rounded-full') &&
          !profileContent.includes('absolute -left-6 top-0 w-6 h-6')
  }
];

let allPassed = true;
tests.forEach(t => {
  console.log((t.pass ? 'PASS: ' : 'FAIL: ') + t.name);
  if (!t.pass) allPassed = false;
});

if (allPassed) {
  console.log('\nALL 9 VERIFICATION CHECKS PASSED SUCCESSFULLY!');
  process.exit(0);
} else {
  console.error('\nSOME CHECKS FAILED!');
  process.exit(1);
}
