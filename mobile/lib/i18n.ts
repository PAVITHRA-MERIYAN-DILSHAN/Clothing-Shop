import { Lang, useSettings } from '../store/settingsStore';

export const LANGS: { code: Lang; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'si', label: 'සිංහල' },
  { code: 'ta', label: 'தமிழ்' },
];

const en: Record<string, string> = {
  tab_home: 'Home', tab_search: 'Search', tab_watchlist: 'Watchlist', tab_cart: 'Cart', tab_profile: 'Profile',
  hello: 'Hello, {name}', find_fit: 'Find your fit', search_ph: 'Search shirts, jeans, dresses', all: 'All', no_products: 'No products in this category yet',
  men: 'Men', women: 'Women', kids: 'Kids', unisex: 'Unisex',
  sort_newest: 'Newest', sort_price_asc: 'Price: low to high', sort_price_desc: 'Price: high to low', sort_popular: 'Most viewed',
  min_price: 'Min LKR', max_price: 'Max LKR', search_ph2: 'Search products or brands', no_matches: 'No matches', no_matches_sub: 'Try a different word, or clear the filters.',
  wl_empty: 'Your watchlist is empty', wl_empty_sub: 'Tap the heart on any product to save it here. We tell you when the price drops.', browse: 'Browse products',
  in_stock: 'In stock', only_left: 'Only {n} left', sold_out: 'Sold out', size: 'Size', colour: 'Colour', quantity: 'Quantity', details: 'Details',
  add_to_cart: 'Add to cart', added: 'Added to cart', view_cart: 'View cart', keep_shopping: 'Keep shopping', you_may_like: 'You may also like', off: '{n}% off', unavailable: 'Not available',
  reviews: 'Reviews', write_review: 'Write a review', edit_review: 'Edit your review', no_reviews: 'No reviews yet', your_rating: 'Your rating', your_comment: 'Your comment', add_photo: 'Add photo', submit_review: 'Submit review', thanks_review: 'Thanks for your review!', pick_rating: 'Pick a star rating', verified_buyer: 'Verified buyer',
  cart_empty: 'Your cart is empty', cart_empty_sub: 'Add something you like and it will show up here.', start_shopping: 'Start shopping', total: 'Total', checkout: 'Checkout',
  delivery_details: 'Delivery details', address: 'Address', phone: 'Phone', district: 'District', select_district: 'Select district', coupon: 'Coupon code', apply: 'Apply', coupon_applied: 'Coupon applied', order_summary: 'Order summary', subtotal: 'Subtotal', discount: 'Discount', delivery: 'Delivery', free: 'Free', pay_payhere: 'Pay with PayHere', fill_details: 'Enter your address, phone and district', free_over: 'Free delivery over {amount}',
  my_orders: 'My orders', no_orders: 'No orders yet', no_orders_sub: 'Your orders will show up here.', cancel_order: 'Cancel order', cancel_q: 'Cancel this order?', cancel_paid_note: 'You already paid. We will refund you after cancelling.', yes_cancel: 'Yes, cancel', keep_order: 'Keep order', invoice: 'Invoice', track: 'Track order', hide: 'Hide', pay_now: 'Pay now',
  st_preparing: 'Paid, preparing', st_shipped: 'Shipped', st_delivered: 'Delivered', st_awaiting: 'Awaiting payment', st_failed: 'Payment failed', st_cancelled: 'Cancelled', st_refund_pending: 'Refund pending', st_refunded: 'Refunded',
  ev_placed: 'Order placed', ev_paid: 'Payment received', ev_shipped: 'Shipped', ev_delivered: 'Delivered', ev_cancelled: 'Cancelled', ev_refunded: 'Refunded',
  edit_profile: 'Edit profile', recently_viewed: 'Recently viewed', notifications: 'Notifications', language: 'Language', appearance: 'Appearance', light: 'Light', dark: 'Dark', system: 'System', logout: 'Log out', logout_q: 'Do you want to log out?', admin_panel: 'Admin panel', staff_panel: 'Staff panel', save_changes: 'Save changes', saved: 'Saved', profile_updated: 'Your profile is updated.', full_name: 'Full name', change_photo: 'Change photo', change_password: 'Change password (optional)', current_password: 'Current password', new_password: 'New password',
  login: 'Log in', signup: 'Sign up', email: 'Email', password: 'Password', confirm_password: 'Confirm password', forgot_password: 'Forgot password?', no_account: 'No account?', have_account: 'Already registered?', login_sub: 'Log in to continue shopping', create_account: 'Create your account', signup_sub: 'We will email you a 6 digit code to verify it', send_code: 'Send verification code', check_email: 'Check your email', code_sent: 'We sent a 6 digit code to {email}. It expires in 10 minutes.', verify_email: 'Verify email', resend_code: 'Resend code', resend_in: 'Resend code in {n}s', reset_password: 'Reset password', reset_sub: 'Enter your email and we will send you a code', send_reset: 'Send reset code', code: 'Code', reset_btn: 'Change password', reset_done: 'Password changed. Log in with your new password.', back_to_login: 'Back to log in',
  no_notifications: 'No notifications yet', mark_all: 'Mark all read', clear: 'Clear', history_empty: 'Nothing viewed yet', history_empty_sub: 'Products you open will be listed here.', clear_history_q: 'Remove all recently viewed products?',
  cancel: 'Cancel', delete: 'Delete', ok: 'OK', error: 'Error', confirm: 'Confirm',
};

const si: Record<string, string> = {
  tab_home: 'මුල් පිටුව', tab_search: 'සොයන්න', tab_watchlist: 'ප්‍රියතම', tab_cart: 'කරත්තය', tab_profile: 'පැතිකඩ',
  hello: 'ආයුබෝවන්, {name}', find_fit: 'ඔබට ගැලපෙන ඇඳුම සොයන්න', search_ph: 'ෂර්ට්, ජීන්ස්, ගවුම් සොයන්න', all: 'සියල්ල', no_products: 'මෙම ප්‍රවර්ගයේ තවම භාණ්ඩ නැත',
  men: 'පිරිමි', women: 'කාන්තා', kids: 'ළමා', unisex: 'යුනිසෙක්ස්',
  sort_newest: 'අලුත්ම', sort_price_asc: 'මිල: අඩු සිට වැඩි', sort_price_desc: 'මිල: වැඩි සිට අඩු', sort_popular: 'වැඩිපුරම නරඹපු',
  min_price: 'අවම රු.', max_price: 'උපරිම රු.', search_ph2: 'භාණ්ඩ හෝ සන්නාම සොයන්න', no_matches: 'ගැලපෙන දෙයක් නැත', no_matches_sub: 'වෙනත් වචනයක් උත්සාහ කරන්න, නැත්නම් පෙරහන් ඉවත් කරන්න.',
  wl_empty: 'ඔබගේ ප්‍රියතම ලැයිස්තුව හිස්ය', wl_empty_sub: 'භාණ්ඩයක හදවත ඔබා මෙහි සුරකින්න. මිල අඩු වුණාම අපි දන්වමු.', browse: 'භාණ්ඩ බලන්න',
  in_stock: 'තොගයේ ඇත', only_left: 'ඉතිරිව ඇත්තේ {n} යි', sold_out: 'තොග අවසන්', size: 'ප්‍රමාණය', colour: 'වර්ණය', quantity: 'ගණන', details: 'විස්තර',
  add_to_cart: 'කරත්තයට දමන්න', added: 'කරත්තයට එක් කළා', view_cart: 'කරත්තය බලන්න', keep_shopping: 'සාප්පු සවාරිය දිගටම', you_may_like: 'ඔබ කැමති විය හැකි තවත්', off: '{n}% වට්ටම්', unavailable: 'නැත',
  reviews: 'සමාලෝචන', write_review: 'සමාලෝචනයක් ලියන්න', edit_review: 'ඔබේ සමාලෝචනය සංස්කරණය', no_reviews: 'තවම සමාලෝචන නැත', your_rating: 'ඔබේ ඇගයීම', your_comment: 'ඔබේ අදහස', add_photo: 'ඡායාරූපයක් එක් කරන්න', submit_review: 'යවන්න', thanks_review: 'ඔබේ සමාලෝචනයට ස්තුතියි!', pick_rating: 'තරු ගණන තෝරන්න', verified_buyer: 'තහවුරු කළ ගැනුම්කරු',
  cart_empty: 'ඔබේ කරත්තය හිස්ය', cart_empty_sub: 'ඔබ කැමති දෙයක් එක් කරන්න, එය මෙහි පෙනේවි.', start_shopping: 'සාප්පු සවාරිය අරඹන්න', total: 'මුළු මුදල', checkout: 'ගෙවීමට යන්න',
  delivery_details: 'බෙදාහැරීමේ විස්තර', address: 'ලිපිනය', phone: 'දුරකථන අංකය', district: 'දිස්ත්‍රික්කය', select_district: 'දිස්ත්‍රික්කය තෝරන්න', coupon: 'කූපන් කේතය', apply: 'යොදන්න', coupon_applied: 'කූපනය යෙදුවා', order_summary: 'ඇණවුම් සාරාංශය', subtotal: 'උප එකතුව', discount: 'වට්ටම', delivery: 'බෙදාහැරීම', free: 'නොමිලේ', pay_payhere: 'PayHere මගින් ගෙවන්න', fill_details: 'ලිපිනය, දුරකථන අංකය සහ දිස්ත්‍රික්කය ඇතුළත් කරන්න', free_over: '{amount} ට වැඩි ඇණවුම් සඳහා නොමිලේ බෙදාහැරීම',
  my_orders: 'මගේ ඇණවුම්', no_orders: 'තවම ඇණවුම් නැත', no_orders_sub: 'ඔබේ ඇණවුම් මෙහි පෙනේවි.', cancel_order: 'ඇණවුම අවලංගු කරන්න', cancel_q: 'මෙම ඇණවුම අවලංගු කරන්නද?', cancel_paid_note: 'ඔබ දැනටමත් ගෙවා ඇත. අවලංගු කළ පසු මුදල ආපසු ගෙවනු ඇත.', yes_cancel: 'ඔව්, අවලංගු කරන්න', keep_order: 'ඇණවුම තබාගන්න', invoice: 'ඉන්වොයිසිය', track: 'ඇණවුම සොයන්න', hide: 'සඟවන්න', pay_now: 'දැන් ගෙවන්න',
  st_preparing: 'ගෙවා ඇත, සූදානම් කරමින්', st_shipped: 'යවා ඇත', st_delivered: 'බෙදා හැර ඇත', st_awaiting: 'ගෙවීම බලාපොරොත්තුවෙන්', st_failed: 'ගෙවීම අසාර්ථකයි', st_cancelled: 'අවලංගුයි', st_refund_pending: 'මුදල් ආපසු ගෙවීමට නියමිතයි', st_refunded: 'මුදල් ආපසු ගෙවා ඇත',
  ev_placed: 'ඇණවුම ලැබුණා', ev_paid: 'ගෙවීම ලැබුණා', ev_shipped: 'යවා ඇත', ev_delivered: 'බෙදා හැර ඇත', ev_cancelled: 'අවලංගු කළා', ev_refunded: 'මුදල් ආපසු ගෙවා ඇත',
  edit_profile: 'පැතිකඩ සංස්කරණය', recently_viewed: 'මෑතදී නැරඹූ', notifications: 'දැනුම්දීම්', language: 'භාෂාව', appearance: 'පෙනුම', light: 'ලා', dark: 'අඳුරු', system: 'පද්ධතිය', logout: 'ඉවත් වන්න', logout_q: 'ඔබට ඉවත් වීමට අවශ්‍යද?', admin_panel: 'පරිපාලක පුවරුව', staff_panel: 'කාර්ය මණ්ඩල පුවරුව', save_changes: 'වෙනස්කම් සුරකින්න', saved: 'සුරැකුණා', profile_updated: 'ඔබේ පැතිකඩ යාවත්කාලීන විය.', full_name: 'සම්පූර්ණ නම', change_photo: 'ඡායාරූපය මාරු කරන්න', change_password: 'මුරපදය වෙනස් කරන්න (අත්‍යවශ්‍ය නොවේ)', current_password: 'වත්මන් මුරපදය', new_password: 'නව මුරපදය',
  login: 'ඇතුල් වන්න', signup: 'ලියාපදිංචි වන්න', email: 'ඊමේල්', password: 'මුරපදය', confirm_password: 'මුරපදය තහවුරු කරන්න', forgot_password: 'මුරපදය අමතකද?', no_account: 'ගිණුමක් නැද්ද?', have_account: 'දැනටමත් ලියාපදිංචි වී ඇද්ද?', login_sub: 'සාප්පු සවාරිය දිගටම කරගෙන යාමට ඇතුල් වන්න', create_account: 'ඔබේ ගිණුම සාදන්න', signup_sub: 'තහවුරු කිරීමට අපි ඊමේල් එකකින් ඉලක්කම් 6ක කේතයක් එවන්නෙමු', send_code: 'තහවුරු කිරීමේ කේතය එවන්න', check_email: 'ඔබේ ඊමේල් බලන්න', code_sent: '{email} වෙත ඉලක්කම් 6ක කේතයක් එවා ඇත. එය විනාඩි 10කින් කල් ඉකුත් වේ.', verify_email: 'ඊමේල් තහවුරු කරන්න', resend_code: 'කේතය නැවත එවන්න', resend_in: 'තත්පර {n}කින් නැවත එවන්න', reset_password: 'මුරපදය යළි පිහිටුවන්න', reset_sub: 'ඔබේ ඊමේල් ලිපිනය ඇතුළත් කරන්න, අපි කේතයක් එවන්නෙමු', send_reset: 'කේතය එවන්න', code: 'කේතය', reset_btn: 'මුරපදය වෙනස් කරන්න', reset_done: 'මුරපදය වෙනස් විය. නව මුරපදයෙන් ඇතුල් වන්න.', back_to_login: 'ඇතුල් වීමට ආපසු',
  no_notifications: 'තවම දැනුම්දීම් නැත', mark_all: 'සියල්ල කියවූ ලෙස සලකුණු කරන්න', clear: 'මකන්න', history_empty: 'තවම කිසිවක් නරඹා නැත', history_empty_sub: 'ඔබ විවෘත කරන භාණ්ඩ මෙහි ලැයිස්තුගත වේ.', clear_history_q: 'මෑතදී නැරඹූ සියල්ල ඉවත් කරන්නද?',
  cancel: 'අවලංගු', delete: 'මකන්න', ok: 'හරි', error: 'දෝෂයකි', confirm: 'තහවුරු කරන්න',
};

const ta: Record<string, string> = {
  tab_home: 'முகப்பு', tab_search: 'தேடு', tab_watchlist: 'விருப்பப்பட்டியல்', tab_cart: 'கூடை', tab_profile: 'சுயவிவரம்',
  hello: 'வணக்கம், {name}', find_fit: 'உங்களுக்கு ஏற்றதைத் தேடுங்கள்', search_ph: 'சட்டை, ஜீன்ஸ், உடைகளைத் தேடுங்கள்', all: 'அனைத்தும்', no_products: 'இந்த வகையில் இன்னும் பொருட்கள் இல்லை',
  men: 'ஆண்கள்', women: 'பெண்கள்', kids: 'குழந்தைகள்', unisex: 'யுனிசெக்ஸ்',
  sort_newest: 'புதியவை', sort_price_asc: 'விலை: குறைந்தது முதல்', sort_price_desc: 'விலை: அதிகம் முதல்', sort_popular: 'அதிகம் பார்த்தவை',
  min_price: 'குறைந்தபட்சம் ரூ.', max_price: 'அதிகபட்சம் ரூ.', search_ph2: 'பொருட்கள் அல்லது பிராண்டுகளைத் தேடுங்கள்', no_matches: 'பொருத்தம் இல்லை', no_matches_sub: 'வேறு சொல்லை முயற்சிக்கவும் அல்லது வடிகட்டிகளை நீக்கவும்.',
  wl_empty: 'உங்கள் விருப்பப்பட்டியல் காலியாக உள்ளது', wl_empty_sub: 'எந்தப் பொருளிலும் இதயத்தைத் தட்டி இங்கே சேமிக்கவும். விலை குறைந்தால் தெரிவிப்போம்.', browse: 'பொருட்களைப் பார்க்க',
  in_stock: 'கையிருப்பில் உள்ளது', only_left: 'இன்னும் {n} மட்டுமே உள்ளது', sold_out: 'விற்றுத் தீர்ந்தது', size: 'அளவு', colour: 'நிறம்', quantity: 'எண்ணிக்கை', details: 'விவரங்கள்',
  add_to_cart: 'கூடையில் சேர்', added: 'கூடையில் சேர்க்கப்பட்டது', view_cart: 'கூடையைப் பார்', keep_shopping: 'தொடர்ந்து வாங்கு', you_may_like: 'நீங்கள் விரும்பக்கூடியவை', off: '{n}% தள்ளுபடி', unavailable: 'கிடைக்கவில்லை',
  reviews: 'மதிப்புரைகள்', write_review: 'மதிப்புரை எழுதுங்கள்', edit_review: 'உங்கள் மதிப்புரையைத் திருத்து', no_reviews: 'இன்னும் மதிப்புரைகள் இல்லை', your_rating: 'உங்கள் மதிப்பீடு', your_comment: 'உங்கள் கருத்து', add_photo: 'புகைப்படம் சேர்', submit_review: 'சமர்ப்பி', thanks_review: 'உங்கள் மதிப்புரைக்கு நன்றி!', pick_rating: 'நட்சத்திர மதிப்பீட்டைத் தேர்ந்தெடுக்கவும்', verified_buyer: 'சரிபார்க்கப்பட்ட வாங்குபவர்',
  cart_empty: 'உங்கள் கூடை காலியாக உள்ளது', cart_empty_sub: 'விரும்பியதைச் சேருங்கள், அது இங்கே தோன்றும்.', start_shopping: 'வாங்கத் தொடங்கு', total: 'மொத்தம்', checkout: 'பணம் செலுத்த',
  delivery_details: 'விநியோக விவரங்கள்', address: 'முகவரி', phone: 'தொலைபேசி', district: 'மாவட்டம்', select_district: 'மாவட்டத்தைத் தேர்ந்தெடுக்கவும்', coupon: 'கூப்பன் குறியீடு', apply: 'பயன்படுத்து', coupon_applied: 'கூப்பன் பயன்படுத்தப்பட்டது', order_summary: 'ஆர்டர் சுருக்கம்', subtotal: 'துணை மொத்தம்', discount: 'தள்ளுபடி', delivery: 'விநியோகம்', free: 'இலவசம்', pay_payhere: 'PayHere மூலம் செலுத்து', fill_details: 'முகவரி, தொலைபேசி, மாவட்டத்தை உள்ளிடவும்', free_over: '{amount}க்கு மேல் இலவச விநியோகம்',
  my_orders: 'எனது ஆர்டர்கள்', no_orders: 'இன்னும் ஆர்டர்கள் இல்லை', no_orders_sub: 'உங்கள் ஆர்டர்கள் இங்கே தோன்றும்.', cancel_order: 'ஆர்டரை ரத்து செய்', cancel_q: 'இந்த ஆர்டரை ரத்து செய்யவா?', cancel_paid_note: 'நீங்கள் ஏற்கனவே பணம் செலுத்தியுள்ளீர்கள். ரத்து செய்த பிறகு பணம் திருப்பித் தரப்படும்.', yes_cancel: 'ஆம், ரத்து செய்', keep_order: 'ஆர்டரை வைத்திரு', invoice: 'விலைப்பட்டியல்', track: 'ஆர்டரைக் கண்காணி', hide: 'மறை', pay_now: 'இப்போது செலுத்து',
  st_preparing: 'பணம் செலுத்தப்பட்டது, தயாராகிறது', st_shipped: 'அனுப்பப்பட்டது', st_delivered: 'வழங்கப்பட்டது', st_awaiting: 'பணம் செலுத்த காத்திருக்கிறது', st_failed: 'பணம் செலுத்துதல் தோல்வி', st_cancelled: 'ரத்து செய்யப்பட்டது', st_refund_pending: 'பணம் திரும்ப நிலுவையில்', st_refunded: 'பணம் திருப்பித் தரப்பட்டது',
  ev_placed: 'ஆர்டர் பெறப்பட்டது', ev_paid: 'பணம் பெறப்பட்டது', ev_shipped: 'அனுப்பப்பட்டது', ev_delivered: 'வழங்கப்பட்டது', ev_cancelled: 'ரத்து செய்யப்பட்டது', ev_refunded: 'பணம் திருப்பித் தரப்பட்டது',
  edit_profile: 'சுயவிவரத்தைத் திருத்து', recently_viewed: 'சமீபத்தில் பார்த்தவை', notifications: 'அறிவிப்புகள்', language: 'மொழி', appearance: 'தோற்றம்', light: 'ஒளி', dark: 'இருள்', system: 'கணினி', logout: 'வெளியேறு', logout_q: 'வெளியேற விரும்புகிறீர்களா?', admin_panel: 'நிர்வாகப் பலகை', staff_panel: 'பணியாளர் பலகை', save_changes: 'மாற்றங்களைச் சேமி', saved: 'சேமிக்கப்பட்டது', profile_updated: 'உங்கள் சுயவிவரம் புதுப்பிக்கப்பட்டது.', full_name: 'முழுப் பெயர்', change_photo: 'புகைப்படத்தை மாற்று', change_password: 'கடவுச்சொல்லை மாற்று (விருப்பம்)', current_password: 'தற்போதைய கடவுச்சொல்', new_password: 'புதிய கடவுச்சொல்',
  login: 'உள்நுழை', signup: 'பதிவு செய்', email: 'மின்னஞ்சல்', password: 'கடவுச்சொல்', confirm_password: 'கடவுச்சொல்லை உறுதிசெய்', forgot_password: 'கடவுச்சொல் மறந்துவிட்டதா?', no_account: 'கணக்கு இல்லையா?', have_account: 'ஏற்கனவே பதிவு செய்துள்ளீர்களா?', login_sub: 'தொடர்ந்து வாங்க உள்நுழையுங்கள்', create_account: 'உங்கள் கணக்கை உருவாக்குங்கள்', signup_sub: 'உறுதிசெய்ய 6 இலக்கக் குறியீட்டை மின்னஞ்சலில் அனுப்புவோம்', send_code: 'உறுதிப்படுத்தல் குறியீட்டை அனுப்பு', check_email: 'உங்கள் மின்னஞ்சலைப் பாருங்கள்', code_sent: '{email} க்கு 6 இலக்கக் குறியீடு அனுப்பினோம். 10 நிமிடங்களில் காலாவதியாகும்.', verify_email: 'மின்னஞ்சலை உறுதிசெய்', resend_code: 'குறியீட்டை மீண்டும் அனுப்பு', resend_in: '{n} வினாடியில் மீண்டும் அனுப்பலாம்', reset_password: 'கடவுச்சொல்லை மீட்டமை', reset_sub: 'உங்கள் மின்னஞ்சலை உள்ளிடுங்கள், குறியீட்டை அனுப்புவோம்', send_reset: 'குறியீட்டை அனுப்பு', code: 'குறியீடு', reset_btn: 'கடவுச்சொல்லை மாற்று', reset_done: 'கடவுச்சொல் மாற்றப்பட்டது. புதிய கடவுச்சொல்லுடன் உள்நுழையுங்கள்.', back_to_login: 'உள்நுழைவுக்குத் திரும்பு',
  no_notifications: 'இன்னும் அறிவிப்புகள் இல்லை', mark_all: 'அனைத்தையும் படித்ததாகக் குறி', clear: 'அழி', history_empty: 'இன்னும் எதையும் பார்க்கவில்லை', history_empty_sub: 'நீங்கள் திறக்கும் பொருட்கள் இங்கே பட்டியலிடப்படும்.', clear_history_q: 'சமீபத்தில் பார்த்த அனைத்தையும் நீக்கவா?',
  cancel: 'ரத்து', delete: 'நீக்கு', ok: 'சரி', error: 'பிழை', confirm: 'உறுதிசெய்',
};

const dict: Record<Lang, Record<string, string>> = { en, si, ta };

export function useT() {
  const lang = useSettings((s) => s.lang);
  return (key: string, vars?: Record<string, string | number>) => {
    let out = dict[lang][key] ?? en[key] ?? key;
    if (vars) for (const k of Object.keys(vars)) out = out.replace(`{${k}}`, String(vars[k]));
    return out;
  };
}
