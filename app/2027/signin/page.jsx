import Masthead from '@/components/pg/Masthead';
import TabBar from '@/components/pg/TabBar';
import SignIn from '@/components/pg/SignIn';
import { POOL } from '@/data/pool2027';

export const metadata = { title: `Sign in · ${POOL.host} ${POOL.poolName} ${POOL.year}` };

export default function SignInPage() {
  return (
    <>
      <div className="pg-wrap">
        <Masthead current="/2027/me" left="Patron sign-in" right="No password needed" />
        <SignIn />
      </div>
      <TabBar current="/2027/me" />
    </>
  );
}
