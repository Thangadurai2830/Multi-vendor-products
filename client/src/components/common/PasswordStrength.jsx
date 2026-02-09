import { motion } from 'framer-motion';

const PasswordStrength = ({ password = '' }) => {
  const getPasswordStrength = (pwd) => {
    if (!pwd) return { strength: 0, label: '', color: '' };

    let strength = 0;
    let checks = {
      length: pwd.length >= 8,
      lowercase: /[a-z]/.test(pwd),
      uppercase: /[A-Z]/.test(pwd),
      number: /[0-9]/.test(pwd),
      special: /[^A-Za-z0-9]/.test(pwd),
    };

    strength = Object.values(checks).filter(Boolean).length;

    let label = '';
    let color = '';

    if (strength <= 2) {
      label = 'Weak';
      color = 'red';
    } else if (strength === 3) {
      label = 'Fair';
      color = 'yellow';
    } else if (strength === 4) {
      label = 'Good';
      color = 'blue';
    } else {
      label = 'Strong';
      color = 'green';
    }

    return { strength, label, color, checks };
  };

  const { strength, label, color, checks } = getPasswordStrength(password);

  const colorClasses = {
    red: 'bg-red-500',
    yellow: 'bg-yellow-500',
    blue: 'bg-blue-500',
    green: 'bg-green-500',
  };

  if (!password) return null;

  return (
    <div className="mt-2">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs text-gray-600 dark:text-gray-400">
          Password Strength
        </span>
        <span
          className={`text-xs font-medium ${
            color === 'red'
              ? 'text-red-600'
              : color === 'yellow'
              ? 'text-yellow-600'
              : color === 'blue'
              ? 'text-blue-600'
              : 'text-green-600'
          }`}
        >
          {label}
        </span>
      </div>
      <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${(strength / 5) * 100}%` }}
          transition={{ duration: 0.3 }}
          className={`h-2 rounded-full ${colorClasses[color]}`}
        />
      </div>
      <div className="mt-2 space-y-1">
        {[
          { key: 'length', text: 'At least 8 characters' },
          { key: 'lowercase', text: 'One lowercase letter' },
          { key: 'uppercase', text: 'One uppercase letter' },
          { key: 'number', text: 'One number' },
          { key: 'special', text: 'One special character' },
        ].map((check) => (
          <div key={check.key} className="flex items-center space-x-2 text-xs">
            <motion.div
              initial={false}
              animate={{
                scale: checks[check.key] ? [1, 1.2, 1] : 1,
              }}
              transition={{ duration: 0.2 }}
            >
              {checks[check.key] ? (
                <span className="text-green-500">✓</span>
              ) : (
                <span className="text-gray-400">○</span>
              )}
            </motion.div>
            <span
              className={
                checks[check.key]
                  ? 'text-green-600 dark:text-green-400'
                  : 'text-gray-500 dark:text-gray-400'
              }
            >
              {check.text}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PasswordStrength;

