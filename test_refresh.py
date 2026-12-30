import datetime
import unittest
from unittest.mock import patch
import refresh

day = datetime.date(2026, 1, 1)


class Tests(unittest.TestCase):
    def test_terms(self):
        text = refresh.RULES['citi']['checks']['Citi Travel']
        self.assertEqual(refresh.extract('citi',text,day)['matched'], ['Citi Travelciti'])
        self.assertFalse(refresh.extract('citi',text.replace('$500','$600'),day)['matched'])

    @patch('refresh.fetch',side_effect=['Incomplete page', refresh.RULES['quest']['checks']['Instacart']])
    def test_retry(self, fetch):
        result = refresh.check('quest')
        self.assertEqual(fetch.call_count, 2)
        self.assertEqual(result['matched'], ['Instacartquest'])
        self.assertEqual(result['status'], 'changed')

    def test_amex(self):
        text = ('Log In to See More Offers Store Spend $100 or more, earn $10 back* '
                'Earn a $10 statement credit after spending a minimum of $100 by 2/1/2026. See terms. Learn More')
        self.assertEqual(refresh.extract('amex',text,day)['offers'][0]['end'],'2026-02-01')
        with self.assertRaises(ValueError):
            refresh.extract('amex',text,datetime.date(2026,2,2))

    def test_chase(self):
        text = 'Featured Chase Offers check back often. A Up to $20 cash back B Up to 5% cash back See Eligible Chase Offers'
        self.assertEqual(refresh.extract('chase',text,day)['offers'][1]['name'],'B')

    @patch('refresh.fetch',side_effect=TimeoutError)
    def test_offline(self, _):
        self.assertNotIn('checked',refresh.check('plat'))
