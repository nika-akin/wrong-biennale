"""Loads the original ZoeDepth model (ZoeD_M12_N) from external/, see get_models.sh."""
import sys, types, warnings
from common import EXTERNAL
warnings.filterwarnings('ignore'); sys.path.insert(0, str(EXTERNAL / 'ZoeDepth'))
sys.modules['timm.models.maxxvit'] = m = types.ModuleType('timm.models.maxxvit'); m.__all__ = []       # unused here; does not load on Python 3.11 and newer
import torch
_load = torch.hub.load
def _local(repo, name, **k): k.pop('force_reload', None); k.pop('trust_repo', None); return _load(str(EXTERNAL / 'MiDaS'), name, source='local', **{**k, 'pretrained': False})
torch.hub.load = _local
def model():
    from zoedepth.models.builder import build_model
    from zoedepth.utils.config import get_config
    c = get_config('zoedepth', 'infer'); c.pretrained_resource = None; net = build_model(c)
    s = torch.load(EXTERNAL / 'ZoeD_M12_N.pt', map_location='cpu', weights_only=True); net.load_state_dict(s.get('model', s), strict=True); return net.eval()
