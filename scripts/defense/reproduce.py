"""Reproduce the toy examples in the defense. Input is synthetic. Offline only."""
import json, os, sys
from pathlib import Path
os.environ.update(HF_HUB_OFFLINE="1", TRANSFORMERS_OFFLINE="1", TOKENIZERS_PARALLELISM="false", OMP_NUM_THREADS="1", OPENBLAS_NUM_THREADS="1", MKL_NUM_THREADS="1")
import numpy as np, sklearn, torch, transformers
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import Ridge
sys.path.insert(0,str(Path.cwd()/'ml'))
from src.extract_embeddings import EmbeddingExtractor, MODEL_NAME, MODEL_REVISION
torch.set_num_threads(1)
docs=["miro carteles","miro carteles nuevos","miro fachadas","miro fachadas altas"]
vec=TfidfVectorizer(ngram_range=(1,2),max_features=10000,min_df=2,sublinear_tf=True)
mat=vec.fit_transform(docs).toarray()
ext=EmbeddingExtractor()
vectors=ext.encode([docs[0],docs[2]])
tokens=[ext._tokenizer.convert_ids_to_tokens(ext._tokenizer.encode(s)) for s in [docs[0],docs[2]]]
assert vectors.shape==(2,768)
assert np.isfinite(vectors).all()
model=Ridge(alpha=1).fit([[-1],[0],[1]],[40,50,60])
prediction=float(model.predict([[.75]])[0])
assert abs(prediction-55)<1e-9
out={'documents':docs,'tfidf':{'vocabulary':vec.get_feature_names_out().tolist(),'idf':vec.idf_.round(6).tolist(),'x':mat.round(6).tolist()},'distilbert':{'name':MODEL_NAME,'revision':MODEL_REVISION,'tokens':tokens,'vectors':np.round(vectors.astype(float),6).tolist()},'ridge':{'alpha':1,'intercept':model.intercept_,'coef':model.coef_[0],'pred':prediction},'versions':{'scikit_learn':sklearn.__version__,'torch':torch.__version__,'transformers':transformers.__version__}}
path=Path(__file__).with_name("example.json")
path.write_text(json.dumps(out,ensure_ascii=False,separators=(',',':'))+'\n')
print('TF-IDF',out['tfidf']['vocabulary'],out['tfidf']['x'][0])
print('DistilBERT',tokens,vectors.shape, vectors[:,:6])
print('Ridge',out['ridge'])
