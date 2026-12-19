const { z } = require('zod');

const signupSchema = z.object({
  username: z
    .string()
    .trim()
    .min(3, 'Username must be at least 3 characters')
    .max(30, 'Username must be at most 30 characters')
    .regex(/^[a-zA-Z0-9_]+$/, 'Username may only contain letters, numbers, and underscores'),
  email: z.string().trim().email('Invalid email address'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/(?=.*[a-zA-Z])(?=.*[0-9])/, 'Password must contain at least one letter and one number'),
}).strict();

const loginSchema = z.object({
  email: z.string().trim().min(1, 'Email is required'),
  password: z.string().min(1, 'Password is required'),
}).strict();

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z
    .string()
    .min(8, 'New password must be at least 8 characters')
    .regex(/(?=.*[a-zA-Z])(?=.*[0-9])/, 'New password must contain at least one letter and one number'),
}).strict();

function makeValidator(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      // Zod v4 exposes `issues` (v3 used `errors`). Support both cleanly.
      const issueList = result.error.issues || result.error.errors || [];
      const errors = issueList.map((e) => ({
        field: Array.isArray(e.path) ? e.path.join('.') : '',
        message: e.message,
      }));
      return res.status(400).json({ success: false, message: 'Validation failed', errors });
    }
    req.body = result.data;
    next();
  };
}

const validateSignup = makeValidator(signupSchema);
const validateLogin = makeValidator(loginSchema);
const validateChangePassword = makeValidator(changePasswordSchema);

module.exports = { validateSignup, validateLogin, validateChangePassword, makeValidator };
