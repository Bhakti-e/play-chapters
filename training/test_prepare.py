import unittest
from prepare import rows
class PreparationTest(unittest.TestCase):
 def test_answer_span_and_unanswerable(self):
  d={'data':[{'title':'Plants','paragraphs':[{'context':'Roots absorb water.','qas':[{'id':'1','question':'What absorbs water?','answers':[{'answer_start':0,'text':'Roots'}]},{'id':'2','question':'Unsupported','is_impossible':True,'answers':[]},{'id':'3','question':'Bad span','answers':[{'answer_start':5,'text':'Roots'}]}]}]}]}
  result=list(rows(d));self.assertEqual(len(result),1);self.assertIn('Roots absorb water.',result[0]['input'])
if __name__=='__main__':unittest.main()
