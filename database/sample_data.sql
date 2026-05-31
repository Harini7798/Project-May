INSERT INTO aptitude_questions (category, difficulty, question, option_a, option_b, option_c, option_d, correct_option) VALUES
('Quantitative', 'Easy', 'What is 15% of 200?', '20', '25', '30', '35', 'C'),
('Logical Reasoning', 'Medium', 'Find next number: 2, 6, 12, 20, ?', '28', '30', '32', '34', 'B'),
('Verbal Ability', 'Easy', 'Choose the synonym for "rapid"', 'Slow', 'Quick', 'Rigid', 'Rare', 'B');

INSERT INTO coding_questions (title, platform, difficulty, topic) VALUES
('Two Sum', 'LeetCode', 'Easy', 'Arrays'),
('Longest Substring Without Repeating Characters', 'LeetCode', 'Medium', 'Strings'),
('Coin Change', 'LeetCode', 'Medium', 'DP');

INSERT INTO interview_questions (role, question_type, question, source) VALUES
('Software Engineer', 'technical', 'What is the difference between process and thread?', 'preloaded'),
('Data Analyst', 'technical', 'Explain normalization in databases.', 'preloaded'),
('Data Scientist', 'technical', 'What is bias-variance tradeoff?', 'preloaded'),
('Full Stack Developer', 'technical', 'How do you secure JWT tokens in web apps?', 'preloaded'),
('Frontend Developer', 'hr', 'How do you handle feedback from UI reviews?', 'preloaded');
