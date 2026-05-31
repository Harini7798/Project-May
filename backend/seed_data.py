from app import create_app
from config.extensions import db
from models import AptitudeQuestion, CodingQuestion, InterviewQuestion


app = create_app()


with app.app_context():
    if not AptitudeQuestion.query.first():
        db.session.add_all(
            [
                AptitudeQuestion(
                    category='Quantitative',
                    difficulty='Easy',
                    question='What is 20% of 150?',
                    option_a='25',
                    option_b='30',
                    option_c='35',
                    option_d='40',
                    correct_option='B',
                ),
                AptitudeQuestion(
                    category='Logical Reasoning',
                    difficulty='Medium',
                    question='Find the odd one out: 2, 3, 5, 9, 11',
                    option_a='2',
                    option_b='3',
                    option_c='9',
                    option_d='11',
                    correct_option='C',
                ),
                AptitudeQuestion(
                    category='Verbal Ability',
                    difficulty='Easy',
                    question='Choose antonym of "expand"',
                    option_a='Increase',
                    option_b='Stretch',
                    option_c='Shrink',
                    option_d='Grow',
                    correct_option='C',
                ),
            ]
        )

    if not CodingQuestion.query.first():
        db.session.add_all(
            [
                CodingQuestion(title='Two Sum', platform='LeetCode', difficulty='Easy', topic='Arrays'),
                CodingQuestion(
                    title='Longest Common Subsequence',
                    platform='LeetCode',
                    difficulty='Medium',
                    topic='DP',
                ),
            ]
        )

    if not InterviewQuestion.query.first():
        db.session.add_all(
            [
                InterviewQuestion(
                    role='Software Engineer',
                    question_type='technical',
                    question='How does a hash table work internally?',
                    source='preloaded',
                ),
                InterviewQuestion(
                    role='Frontend Developer',
                    question_type='technical',
                    question='What are React hooks and why are they useful?',
                    source='preloaded',
                ),
            ]
        )

    db.session.commit()
    print('Sample data seeded successfully.')
