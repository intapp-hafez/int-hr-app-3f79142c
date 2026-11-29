import {useQuery,useMutation,useQueryClient} from '@tanstack/react-query';
import {supabase} from '@/integrations/supabase/client';
export function TrackingPolicyControl({employeeId,employeeName}:{employeeId:string;employeeName:string}){
 const cache=useQueryClient();
 const roles=useQuery({queryKey:['tracking-policy-role'],queryFn:async()=>{const {data:{user}}=await supabase.auth.getUser();if(!user)return [];const {data,error}=await supabase.from('user_roles').select('role').eq('user_id',user.id);if(error)throw error;return (data??[]).map(r=>r.role);}});
 const canEdit=roles.data?.some(r=>r==='admin'||r==='hr')??false;
 const key=['employee-tracking-policy',employeeId];
 const policy=useQuery({queryKey:key,enabled:canEdit,queryFn:async()=>{const {data,error}=await (supabase as any).from('employee_tracking_policy').select('enabled').eq('user_id',employeeId).maybeSingle();if(error)throw error;return data?.enabled===true;}});
 const change=useMutation({mutationFn:async(enabled:boolean)=>{const {error}=await (supabase as any).rpc('set_employee_tracking_policy',{p_user_id:employeeId,p_enabled:enabled});if(error)throw error;},onSuccess:()=>{void cache.invalidateQueries({queryKey:key});void cache.invalidateQueries({queryKey:['live-tracking-dashboard']});}});
 if(!canEdit)return null;
 return <div className="rounded-xl border p-3"><label className="flex items-center gap-3"><input type="checkbox" checked={policy.data===true} disabled={policy.isPending||!!policy.error||change.isPending} onChange={e=>change.mutate(e.target.checked)}/>Enable work location sharing — {employeeName}</label><p className="text-xs text-slate-500 mt-1">Only during an active attendance session. The employee starts sharing on the phone; changes are audited.</p>{(policy.error||change.error)&&<p role="alert" className="text-red-600">Unable to update tracking policy. Check deployment and permissions.</p>}</div>;
}
