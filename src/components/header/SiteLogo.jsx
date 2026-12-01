import LogoMark from '../common/LogoMark'
import SantaHat from '../holiday/SantaHat'
import { IS_XMAS } from '../holiday/season'

export default function SiteLogo() {
  return (
    <div className="site-logo" style={{ textAlign: 'center', color: '#7e1f38', fontSize: '1rem' }}>
      <a href="/" className="logo-link" style={{ textDecoration: 'none', color: 'inherit' }} rel="home">
        <LogoMark />
        {IS_XMAS && <SantaHat className="cb-santa-hat--logo" width={44} />}
        <div className="logo-text logo-text-cannabuddy">
          CannaBuddy<span className="logo-hub">Hub</span>
        </div>
        <div className="logo-text logo-text-dispensary">Cannabis Dispensary</div>
      </a>
    </div>
  )
}
