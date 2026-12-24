import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { AccountStatus, AccountType } from '../../bureaus/types';
import { BureauGate } from '../../components/BureauGate';
import { BureauTabs } from '../../components/BureauTabs';
import { Screen } from '../../components/Screen';
import { Card, Chip, SectionTitle, text } from '../../components/ui';
import { useCredit } from '../../state/CreditContext';
import { colors, inr } from '../../theme/theme';

const TYPE_LABEL: Record<AccountType, string> = {
  credit_card: 'Credit card',
  home_loan: 'Home loan',
  personal_loan: 'Personal loan',
  auto_loan: 'Auto loan',
  consumer_loan: 'Consumer loan',
};

const STATUS_STYLE: Record<AccountStatus, { label: string; color: string; soft: string }> = {
  active: { label: 'Active', color: colors.good, soft: colors.goodSoft },
  closed: { label: 'Closed', color: colors.inkSoft, soft: colors.line },
  overdue: { label: 'Overdue', color: colors.bad, soft: colors.badSoft },
};

export default function Accounts() {
  const { states, selected, setSelected } = useCredit();
  return (
    <Screen>
      <View style={styles.pad}>
        <Text style={text.h1}>Accounts</Text>
      </View>
      <BureauTabs selected={selected} onSelect={setSelected} states={states} />
      <View style={[styles.pad, { gap: 12 }]}>
        <BureauGate id={selected}>
          {(report) => (
            <>
              {report.accounts.map((a) => {
                const st = STATUS_STYLE[a.status];
                return (
                  <Card key={a.id} style={{ gap: 10 }}>
                    <View style={styles.between}>
                      <Text style={text.h2}>{a.lender}</Text>
                      <Chip label={st.label} color={st.color} soft={st.soft} />
                    </View>
                    <Text style={text.small}>
                      {TYPE_LABEL[a.type]} · opened {new Date(a.openedOn).toLocaleDateString('en-IN')}
                    </Text>
                    <View style={styles.between}>
                      <Text style={text.body}>Limit / amount</Text>
                      <Text style={styles.value}>{inr(a.limitOrAmount)}</Text>
                    </View>
                    <View style={styles.between}>
                      <Text style={text.body}>Outstanding</Text>
                      <Text style={styles.value}>{inr(a.outstanding)}</Text>
                    </View>
                    <Text style={text.small}>Last 12 months</Text>
                    <View style={styles.dots}>
                      {a.paymentHistory.map((ok, i) => (
                        <View
                          key={i}
                          accessibilityLabel={ok ? 'Paid on time' : 'Missed or late'}
                          style={[styles.pay, { backgroundColor: ok ? colors.good : colors.bad }]}
                        />
                      ))}
                    </View>
                  </Card>
                );
              })}

              <SectionTitle>Recent enquiries</SectionTitle>
              <Card style={{ gap: 12 }}>
                {report.enquiries.map((e, i) => (
                  <View key={i} style={styles.between}>
                    <View>
                      <Text style={text.h2}>{e.lender}</Text>
                      <Text style={text.small}>{e.purpose}</Text>
                    </View>
                    <Text style={text.small}>{new Date(e.date).toLocaleDateString('en-IN')}</Text>
                  </View>
                ))}
              </Card>
            </>
          )}
        </BureauGate>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  pad: { paddingHorizontal: 16 },
  between: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  value: { fontSize: 15, fontWeight: '700', color: colors.ink },
  dots: { flexDirection: 'row', gap: 5 },
  pay: { width: 14, height: 14, borderRadius: 7 },
});
