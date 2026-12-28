# Uses the live site like a visitor would: profile, sign up, apply, sign in elsewhere, delete the account.
from playwright.sync_api import sync_playwright as P
import uuid
U='https://zachcunninghamcreations-commits.github.io/job-desk/';em=f'jobdesk.check.{uuid.uuid4().hex[:8]}@example.com';pw=uuid.uuid4().hex;er=[]
with P() as p:
    b=p.chromium.launch(channel='chrome')
    def page():
        g=b.new_context().new_page();g.on('pageerror',lambda e:er.append(str(e)));g.goto(U);g.wait_for_selector('#acct:visible',timeout=20000);g.wait_for_timeout(1500);return g
    g=page();g.fill('#sf [name=titles]','maintenance technician, electrician');g.fill('#sf [name=city]','Everett');g.select_option('#sf [name=st]','WA');g.fill('#sf [name=name]','Check User');g.click('#sf .pri')
    g.wait_for_function("/Found|Nothing new|did not/.test(document.getElementById('livemsg').textContent)",timeout=40000);print('search:',g.inner_text('#livemsg'));print(g.inner_text('#sub'))
    g.click('#acct');g.click('#adsw');g.fill('#em',em);g.fill('#pw',pw);g.click('#adgo');g.wait_for_function("document.getElementById('acct').textContent==='Account'",timeout=20000);print('signed up')
    g.click('#queue .pri[data-open]');g.click('[data-set=applied]');g.wait_for_timeout(4000)
    m=page();m.click('#acct');m.fill('#em',em);m.fill('#pw',pw);m.click('#adgo');m.wait_for_function("document.getElementById('cnt').textContent==='1'",timeout=20000);print('second device:',m.inner_text('#hi'),m.inner_text('#cnt'),'applied')
    m.goto(U+'#profile');m.wait_for_selector('[data-act=kill]');m.click('[data-act=kill]');m.click('[data-act=killyes]');m.wait_for_selector('#v-start:visible',timeout=20000);print('account deleted');print('page errors:',er)
    assert not er
