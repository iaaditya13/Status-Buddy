// Initialize Supabase Client
const supabaseUrl = 'https://qfykvylusetqenzmmszf.supabase.co';
const supabaseKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InFmeWt2eWx1c2V0cWVuem1tc3pmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODIxMDY2NTcsImV4cCI6MjA5NzY4MjY1N30.PcAj5VLDMHKauP-SESkFl3G3icVApxVaJZvPY2yEzak';
const supabaseClient = window.supabase.createClient(supabaseUrl, supabaseKey);

const RAZORPAY_KEY_ID = 'rzp_live_TCJklZ9Twh7l0v';

// State
let currentUser = null;
let currentPhone = '';

// DOM Elements
const stepPhone = document.getElementById('step-phone');
const stepOtp = document.getElementById('step-otp');
const stepCheckout = document.getElementById('step-checkout');
const stepSuccess = document.getElementById('step-success');

const phoneInput = document.getElementById('phone-input');
const otpInput = document.getElementById('otp-input');

const phoneError = document.getElementById('phone-error');
const otpError = document.getElementById('otp-error');
const checkoutError = document.getElementById('checkout-error');

const btnSendOtp = document.getElementById('btn-send-otp');
const btnVerifyOtp = document.getElementById('btn-verify-otp');
const btnSubscribe = document.getElementById('btn-subscribe');

// Initial check for session
async function checkSession() {
  const { data: { session } } = await supabaseClient.auth.getSession();
  if (session) {
    currentUser = session.user;
    checkSubscriptionStatus();
  }
}

async function checkSubscriptionStatus() {
  if (!currentUser) return;
  
  // Check if they already have an active subscription (optional, but good UX)
  // For now, just show the checkout screen
  showStep(stepCheckout);
}

function showStep(stepEl) {
  stepPhone.classList.add('hidden');
  stepOtp.classList.add('hidden');
  stepCheckout.classList.add('hidden');
  stepSuccess.classList.add('hidden');
  stepEl.classList.remove('hidden');
}

// 1. Send OTP
async function sendOTP() {
  const phone = phoneInput.value.trim();
  if (!phone.startsWith('+')) {
    phoneError.innerText = 'Please include country code, e.g. +91';
    return;
  }
  
  phoneError.innerText = '';
  btnSendOtp.disabled = true;
  btnSendOtp.innerText = 'Sending...';

  const { error } = await supabaseClient.auth.signInWithOtp({
    phone: phone
  });

  btnSendOtp.disabled = false;
  btnSendOtp.innerText = 'Send OTP';

  if (error) {
    phoneError.innerText = error.message;
  } else {
    currentPhone = phone;
    showStep(stepOtp);
  }
}

// 2. Verify OTP
async function verifyOTP() {
  const otp = otpInput.value.trim();
  if (otp.length !== 6) {
    otpError.innerText = 'Enter 6 digit code';
    return;
  }

  otpError.innerText = '';
  btnVerifyOtp.disabled = true;
  btnVerifyOtp.innerText = 'Verifying...';

  const { data, error } = await supabaseClient.auth.verifyOtp({
    phone: currentPhone,
    token: otp,
    type: 'sms'
  });

  btnVerifyOtp.disabled = false;
  btnVerifyOtp.innerText = 'Verify Code';

  if (error) {
    otpError.innerText = error.message;
  } else {
    currentUser = data.user;
    checkSubscriptionStatus();
  }
}

// 3. Checkout with Razorpay
async function startCheckout() {
  checkoutError.innerText = '';
  btnSubscribe.disabled = true;
  btnSubscribe.innerText = 'Processing...';

  try {
    const { data: { session } } = await supabaseClient.auth.getSession();
    if (!session) throw new Error("Not logged in");

    // Call the Edge Function
    const response = await fetch(`${supabaseUrl}/functions/v1/razorpay-create-subscription`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${session.access_token}`,
        'Content-Type': 'application/json'
      }
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.error || 'Failed to create subscription');
    }

    const subscriptionId = data.subscription_id;

    // Open Razorpay Checkout
    const options = {
      key: RAZORPAY_KEY_ID,
      subscription_id: subscriptionId,
      name: 'StatusBuddy',
      description: 'Pro Plan ₹250/month',
      prefill: {
        contact: currentPhone || currentUser.phone
      },
      theme: {
        color: '#5856D6'
      },
      handler: function (response) {
        // Successful payment
        console.log("Payment Success:", response);
        showStep(stepSuccess);
      }
    };

    const rzp = new window.Razorpay(options);
    rzp.on('payment.failed', function (response) {
      checkoutError.innerText = response.error.description || 'Payment Failed';
    });
    rzp.open();

  } catch (err) {
    console.error(err);
    checkoutError.innerText = err.message;
  } finally {
    btnSubscribe.disabled = false;
    btnSubscribe.innerText = 'Pay with Razorpay';
  }
}

// Logout
async function logout() {
  await supabaseClient.auth.signOut();
  currentUser = null;
  phoneInput.value = '';
  otpInput.value = '';
  showStep(stepPhone);
}

// Init
checkSession();
